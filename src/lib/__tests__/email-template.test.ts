import { describe, expect, it } from "vitest"

import { buildTicketEmail, escapeHtml } from "@/lib/email-template"

const data = {
  buyerName: "<b>An</b>",
  eventTitle: "Đêm nhạc & ánh sáng",
  eventLocation: "Hà Nội",
  eventStart: "2026-12-30T12:00:00.000Z",
  items: [{ name: "VIP", quantity: 2 }],
  totalAmount: 500000,
  qrCode: "EVT-abc",
  ticketsUrl: "https://example.com/my-tickets",
}

describe("buildTicketEmail", () => {
  it("escapes user-controlled text", () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;")
    const { html } = buildTicketEmail(data, "qr")
    expect(html).not.toContain("<b>An</b>")
    expect(html).toContain("&lt;b&gt;An&lt;/b&gt;")
  })
  it("references the inline QR and includes the code as text", () => {
    const { html, text, subject } = buildTicketEmail(data, "ticket-qr")
    expect(html).toContain('src="cid:ticket-qr"')
    expect(html).toContain("EVT-abc")
    expect(text).toContain("EVT-abc")
    expect(subject).toContain("Đêm nhạc")
  })
})
