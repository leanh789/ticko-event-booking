import { describe, expect, it } from "vitest"

import { matchesKeyword, normalizeText } from "@/lib/text"

describe("normalizeText", () => {
  it("strips Vietnamese accents and lowercases", () => {
    expect(normalizeText("Hà Nội")).toBe("ha noi")
    expect(normalizeText("ĐÊM NHẠC Sài Gòn")).toBe("dem nhac sai gon")
    expect(normalizeText("đường")).toBe("duong")
  })
  it("collapses whitespace", () => {
    expect(normalizeText("  a   b ")).toBe("a b")
  })
})

describe("matchesKeyword", () => {
  const fields = ["Đêm nhạc Trịnh", "Một đêm hoài niệm", "Nhà hát Lớn, Hà Nội"]
  it("matches without accents", () => {
    expect(matchesKeyword(fields, "ha noi")).toBe(true)
    expect(matchesKeyword(fields, "trinh")).toBe(true)
    expect(matchesKeyword(fields, "dem nhac")).toBe(true)
  })
  it("matches with accents and mixed case", () => {
    expect(matchesKeyword(fields, "HÀ NỘI")).toBe(true)
  })
  it("requires every word", () => {
    expect(matchesKeyword(fields, "ha noi bong da")).toBe(false)
  })
  it("empty keyword matches everything; null fields are ignored", () => {
    expect(matchesKeyword([null, undefined], "")).toBe(true)
    expect(matchesKeyword([null, "abc"], "abc")).toBe(true)
  })
})
