import { describe, expect, it } from "vitest"

import { pageHref, pageRange, parsePage, totalPages } from "@/lib/pagination"

describe("pagination", () => {
  it("parsePage falls back to 1 for invalid input", () => {
    expect(parsePage(undefined)).toBe(1)
    expect(parsePage("abc")).toBe(1)
    expect(parsePage("0")).toBe(1)
    expect(parsePage("-3")).toBe(1)
    expect(parsePage("1.5")).toBe(1)
    expect(parsePage("3")).toBe(3)
    expect(parsePage(["2", "5"])).toBe(2)
  })
  it("pageRange is inclusive and 0-based", () => {
    expect(pageRange(1, 20)).toEqual({ from: 0, to: 19 })
    expect(pageRange(3, 20)).toEqual({ from: 40, to: 59 })
  })
  it("totalPages is at least 1", () => {
    expect(totalPages(0, 20)).toBe(1)
    expect(totalPages(20, 20)).toBe(1)
    expect(totalPages(21, 20)).toBe(2)
  })
  it("pageHref keeps filters and omits page 1", () => {
    expect(pageHref("/admin/logs", { problems: "1", order: undefined }, 1)).toBe("/admin/logs?problems=1")
    expect(pageHref("/events", { keyword: "ha noi" }, 2)).toBe("/events?keyword=ha+noi&page=2")
    expect(pageHref("/events", {}, 1)).toBe("/events")
  })
})
