import { describe, expect, it } from "vitest"

import { isAuthorizedCron } from "@/lib/cron-auth"

describe("isAuthorizedCron", () => {
  it("accepts the exact bearer secret", () => {
    expect(isAuthorizedCron("Bearer s3cret", "s3cret")).toBe(true)
  })
  it("rejects when the secret is unset (even with empty header values)", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false)
    expect(isAuthorizedCron("Bearer ", "")).toBe(false)
    expect(isAuthorizedCron(null, undefined)).toBe(false)
  })
  it("rejects wrong or missing credentials", () => {
    expect(isAuthorizedCron("Bearer nope", "s3cret")).toBe(false)
    expect(isAuthorizedCron("s3cret", "s3cret")).toBe(false)
    expect(isAuthorizedCron(null, "s3cret")).toBe(false)
  })
})
