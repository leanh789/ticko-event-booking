import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { eventSlugExists, eventSlugFromPath } from "@/lib/event-exists"

describe("eventSlugFromPath", () => {
  it("extracts a valid slug", () => {
    expect(eventSlugFromPath("/events/dem-nhac-2026")).toBe("dem-nhac-2026")
    expect(eventSlugFromPath("/events/dem-nhac/")).toBe("dem-nhac")
  })
  it("ignores other paths and invalid slugs", () => {
    expect(eventSlugFromPath("/events")).toBeNull()
    expect(eventSlugFromPath("/events/a/b")).toBeNull()
    expect(eventSlugFromPath("/my-tickets")).toBeNull()
    expect(eventSlugFromPath("/events/Bad_Slug")).toBeNull()
    expect(eventSlugFromPath("/events/a%2Fb")).toBeNull()
  })
  it("does not throw on malformed percent-escapes", () => {
    expect(eventSlugFromPath("/events/%E0%A4%A")).toBeNull()
    expect(eventSlugFromPath("/events/%")).toBeNull()
  })
})

describe("eventSlugExists", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pub")
  })
  afterEach(() => vi.unstubAllEnvs())

  const reply = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as Response)

  it("false only when PostgREST returns an empty list", async () => {
    expect(await eventSlugExists("abc", reply([]))).toBe(false)
    expect(await eventSlugExists("abc", reply([{ id: "1" }]))).toBe(true)
  })
  it("uses the publishable key, never the service-role key", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-secret")
    const f = reply([{ id: "1" }])
    await eventSlugExists("abc", f)
    const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1]
    expect(JSON.stringify(init.headers)).toContain("pub")
    expect(JSON.stringify(init.headers)).not.toContain("service-secret")
  })
  it("passes through on HTTP or network errors", async () => {
    expect(await eventSlugExists("abc", reply({ message: "boom" }, false))).toBe(true)
    expect(await eventSlugExists("abc", vi.fn(async () => { throw new Error("net") }))).toBe(true)
  })
  it("passes through when env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
    expect(await eventSlugExists("abc", reply([]))).toBe(true)
  })
})
