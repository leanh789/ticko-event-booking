import { describe, expect, it } from "vitest"

import { loginSchema, registerSchema } from "@/lib/validations/auth"
import { bookingIdSchema, bookingSchema } from "@/lib/validations/booking"
import { checkInResultSchema, qrCodeSchema } from "@/lib/validations/checkin"
import { eventSchema, eventSearchSchema, ticketTypeSchema } from "@/lib/validations/event"

const id = "3f2a1c9e-1b2c-4d5e-8f90-123456789abc"

describe("auth schemas", () => {
  it("accepts valid login and rejects bad email / short password", () => {
    expect(loginSchema.safeParse({ email: "a@b.vn", password: "123456" }).success).toBe(true)
    expect(loginSchema.safeParse({ email: "nope", password: "123456" }).success).toBe(false)
    expect(loginSchema.safeParse({ email: "a@b.vn", password: "123" }).success).toBe(false)
  })
  it("register needs a full name", () => {
    expect(registerSchema.safeParse({ email: "a@b.vn", password: "123456", fullName: "A" }).success).toBe(false)
    expect(registerSchema.safeParse({ email: "a@b.vn", password: "123456", fullName: "An Nguyen" }).success).toBe(true)
  })
})

describe("bookingSchema", () => {
  it("accepts a normal cart", () => {
    expect(bookingSchema.safeParse({ eventId: id, items: [{ ticketTypeId: id, quantity: 2 }] }).success).toBe(true)
  })
  it.each([
    ["empty cart", { eventId: id, items: [] }],
    ["zero quantity", { eventId: id, items: [{ ticketTypeId: id, quantity: 0 }] }],
    ["quantity > 20", { eventId: id, items: [{ ticketTypeId: id, quantity: 21 }] }],
    ["fractional quantity", { eventId: id, items: [{ ticketTypeId: id, quantity: 1.5 }] }],
    ["bad id", { eventId: "x", items: [{ ticketTypeId: id, quantity: 1 }] }],
  ])("rejects %s", (_n, input) => {
    expect(bookingSchema.safeParse(input).success).toBe(false)
  })
  it("bookingIdSchema validates GUIDs", () => {
    expect(bookingIdSchema.safeParse(id).success).toBe(true)
    expect(bookingIdSchema.safeParse("123").success).toBe(false)
  })
})

describe("eventSchema", () => {
  const base = {
    title: "Đêm nhạc",
    slug: "dem-nhac-2026",
    description: "",
    location: "Hà Nội",
    startTime: "2026-12-30T19:00",
    endTime: "2026-12-30T22:00",
    bannerUrl: "",
    category: "Âm nhạc",
    status: "draft" as const,
  }
  it("accepts a valid event", () => {
    expect(eventSchema.safeParse(base).success).toBe(true)
  })
  it("rejects end before start and bad slugs", () => {
    expect(eventSchema.safeParse({ ...base, endTime: "2026-12-30T18:00" }).success).toBe(false)
    expect(eventSchema.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false)
  })
  it("rejects a non-URL banner", () => {
    expect(eventSchema.safeParse({ ...base, bannerUrl: "not a url" }).success).toBe(false)
  })
  it("ticket types need positive quantity and non-negative price", () => {
    expect(ticketTypeSchema.safeParse({ eventId: id, name: "VIP", price: 100000, totalQuantity: 10 }).success).toBe(true)
    expect(ticketTypeSchema.safeParse({ eventId: id, name: "VIP", price: -1, totalQuantity: 10 }).success).toBe(false)
    expect(ticketTypeSchema.safeParse({ eventId: id, name: "VIP", price: 1, totalQuantity: 0 }).success).toBe(false)
  })
  it("search schema validates date format", () => {
    expect(eventSearchSchema.safeParse({ date: "2026-12-30" }).success).toBe(true)
    expect(eventSearchSchema.safeParse({ date: "30/12/2026" }).success).toBe(false)
  })
})

describe("check-in schemas", () => {
  it("accepts ticket QR codes and rejects junk", () => {
    expect(qrCodeSchema.safeParse(" EVT-0123456789abcdef0123456789abcdef ").success).toBe(true)
    expect(qrCodeSchema.safeParse("hello").success).toBe(false)
    expect(qrCodeSchema.safeParse("EVT-'; drop table").success).toBe(false)
  })
  it("parses the RPC result", () => {
    expect(checkInResultSchema.safeParse({ status: "OK", items: [{ name: "VIP", quantity: 1 }] }).success).toBe(true)
    expect(checkInResultSchema.safeParse({ status: "WHATEVER" }).success).toBe(false)
  })
})
