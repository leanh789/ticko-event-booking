import { describe, expect, it } from "vitest"

import { isAuthorizedCron } from "@/lib/cron-auth"
import { buildTicketEmail, escapeHtml } from "@/lib/email-template"
import { eventSlugFromPath } from "@/lib/event-exists"
import { pageHref, pageRange, parsePage, totalPages } from "@/lib/pagination"
import { matchesKeyword, normalizeText } from "@/lib/text"
import { checkInResultSchema, qrCodeSchema } from "@/lib/validations/checkin"

describe("normalizeText edge cases", () => {
  it("handles đ/Đ in any position and precomposed vs decomposed input", () => {
    expect(normalizeText("Đ")).toBe("d")
    expect(normalizeText("ĐỒNG đội")).toBe("dong doi")
    expect(normalizeText("e\u0302\u0301")).toBe("e") // e + combining circumflex + acute
    expect(normalizeText("Ế".normalize("NFC"))).toBe("e")
    expect(normalizeText("Ế".normalize("NFD"))).toBe("e")
  })
  it("handles empty / whitespace-only / tabs / newlines", () => {
    expect(normalizeText("")).toBe("")
    expect(normalizeText(" \t\n ")).toBe("")
    expect(normalizeText("a\n\tb")).toBe("a b")
  })
  it("is idempotent", () => {
    const once = normalizeText("Đêm Nhạc Trịnh  Công Sơn")
    expect(normalizeText(once)).toBe(once)
  })
})

describe("matchesKeyword edge cases", () => {
  it("whitespace-only keyword matches everything", () => {
    expect(matchesKeyword(["x"], "   ")).toBe(true)
  })
  it("no fields + non-empty keyword does not match", () => {
    expect(matchesKeyword([], "abc")).toBe(false)
    expect(matchesKeyword([null], "abc")).toBe(false)
  })
  it("matches words across different fields", () => {
    expect(matchesKeyword(["Đêm nhạc", "Hà Nội"], "nhac ha")).toBe(true)
  })
  it("treats regex / SQL metacharacters literally", () => {
    expect(matchesKeyword(["a.b"], ".*")).toBe(false)
    expect(matchesKeyword(["50% off"], "50%")).toBe(true)
  })
})

describe("pagination bounds", () => {
  it("parsePage clamps nonsense to 1 and rejects beyond max", () => {
    expect(parsePage("")).toBe(1)
    expect(parsePage("10000")).toBe(10_000)
    expect(parsePage("10001")).toBe(1)
    expect(parsePage("1e3")).toBe(1000) // Number("1e3") is a valid integer
    expect(parsePage("NaN")).toBe(1)
    expect(parsePage("Infinity")).toBe(1)
    expect(parsePage([])).toBe(1)
  })
  it("pageRange / totalPages are consistent", () => {
    expect(pageRange(1, 1)).toEqual({ from: 0, to: 0 })
    expect(totalPages(40, 20)).toBe(2)
    expect(totalPages(41, 20)).toBe(3)
    expect(totalPages(-5, 20)).toBe(1)
  })
  it("pageHref encodes values and drops empty params", () => {
    expect(pageHref("/e", { q: "a&b=c", z: "" }, 3)).toBe("/e?q=a%26b%3Dc&page=3")
    expect(pageHref("/e", { n: 0 }, 1)).toBe("/e?n=0")
  })
})

describe("cron auth edge cases", () => {
  it("rejects empty-string secret and header", () => {
    expect(isAuthorizedCron("Bearer ", "")).toBe(false)
    expect(isAuthorizedCron("", "s")).toBe(false)
    expect(isAuthorizedCron(null, undefined)).toBe(false)
  })
  it("is case/scheme/whitespace strict and handles length mismatch without throwing", () => {
    expect(isAuthorizedCron("bearer s", "s")).toBe(false)
    expect(isAuthorizedCron("Bearer s ", "s")).toBe(false)
    expect(isAuthorizedCron("Bearer", "s")).toBe(false)
    expect(isAuthorizedCron("Bearer s", "s")).toBe(true)
    expect(isAuthorizedCron("Bearer ünï", "ünï")).toBe(true)
  })
})

describe("event slug path parsing", () => {
  it("rejects traversal, encoded slashes, uppercase, nested paths", () => {
    expect(eventSlugFromPath("/events/..")).toBeNull()
    expect(eventSlugFromPath("/events/a%2Fb")).toBeNull()
    expect(eventSlugFromPath("/events/Abc")).toBeNull()
    expect(eventSlugFromPath("/events/a/b")).toBeNull()
    expect(eventSlugFromPath("/events/")).toBeNull()
    expect(eventSlugFromPath("/events/a-b-1/")).toBe("a-b-1")
  })
  // BUG (src/lib/event-exists.ts:7): decodeURIComponent throws URIError -> proxy returns HTTP 500.
  // it.fails documents it; flip to it() once fixed.
  it.fails("does not throw on malformed percent-encoding", () => {
    expect(() => eventSlugFromPath("/events/%E0%A4%A")).not.toThrow()
  })
  it("rejects over-long slugs", () => {
    expect(eventSlugFromPath(`/events/${"a".repeat(161)}`)).toBeNull()
    expect(eventSlugFromPath(`/events/${"a".repeat(160)}`)).toBe("a".repeat(160))
  })
})

describe("check-in schemas", () => {
  it("QR boundaries and trimming", () => {
    expect(qrCodeSchema.safeParse("EVT-1234567").success).toBe(false)
    expect(qrCodeSchema.safeParse("EVT-12345678").success).toBe(true)
    expect(qrCodeSchema.safeParse(` EVT-${"a".repeat(64)} `).success).toBe(true)
    expect(qrCodeSchema.safeParse(`EVT-${"a".repeat(65)}`).success).toBe(false)
    expect(qrCodeSchema.safeParse("evt-12345678").success).toBe(false)
    expect(qrCodeSchema.safeParse("EVT-1234 5678").success).toBe(false)
  })
  it("every RPC status parses; unknown status and null extras behave", () => {
    for (const status of ["OK", "ALREADY_USED", "NOT_PAID", "NOT_FOUND", "FORBIDDEN"]) {
      expect(checkInResultSchema.safeParse({ status }).success).toBe(true)
    }
    expect(checkInResultSchema.safeParse({ status: "WAT" }).success).toBe(false)
    expect(
      checkInResultSchema.safeParse({ status: "NOT_FOUND", booking_id: null, items: [] }).success,
    ).toBe(true)
  })
})

describe("email template edge cases", () => {
  const base = {
    buyerName: null,
    eventTitle: "T",
    eventLocation: "L",
    eventStart: "2026-12-25T12:00:00.000Z",
    items: [{ name: "VIP", quantity: 2 }],
    totalAmount: 1234567.6,
    qrCode: "EVT-abcdefgh",
    ticketsUrl: "https://x.test/my-tickets",
  }
  it("falls back to generic greeting, formats money and VN time zone", () => {
    const m = buildTicketEmail(base, "cid")
    expect(m.html).toContain("Xin chào bạn")
    expect(m.text).toContain("1.234.568đ")
    expect(m.text).toContain("2× VIP")
    expect(m.text).toMatch(/19:00/) // 12:00Z = 19:00 Asia/Ho_Chi_Minh
  })
  it("escapes quotes in attributes (url / cid) and all five chars", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;")
    const m = buildTicketEmail({ ...base, ticketsUrl: 'https://x"><script>' }, 'c"id')
    expect(m.html).not.toContain("<script>")
    expect(m.html).not.toContain('cid:c"id')
  })
})
