import { describe, expect, it } from "vitest"

import { isPayosSampleWebhook } from "@/lib/payos-sample"

describe("isPayosSampleWebhook", () => {
  it("detects PayOS's registration sample", () => {
    expect(isPayosSampleWebhook({ orderCode: 123, reference: "TF230204212323" })).toBe(true)
  })
  it("does not hide real unmatched payments", () => {
    expect(isPayosSampleWebhook({ orderCode: 1766400000123, reference: "FT26001" })).toBe(false)
  })
})
