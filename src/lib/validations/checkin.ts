import { z } from "zod"

/** Ticket QR payload, e.g. `EVT-3f2a…` (see confirm_booking_payment). */
export const qrCodeSchema = z
  .string()
  .trim()
  .regex(/^EVT-[A-Za-z0-9]{8,64}$/, "Mã QR không hợp lệ")

export const checkInResultSchema = z.object({
  status: z.enum(["OK", "ALREADY_USED", "NOT_PAID", "NOT_FOUND", "FORBIDDEN"]),
  booking_id: z.string().nullish(),
  total_amount: z.number().nullish(),
  checked_in_at: z.string().nullish(),
  event_title: z.string().nullish(),
  buyer_name: z.string().nullish(),
  items: z.array(z.object({ name: z.string(), quantity: z.number() })).optional(),
})

export type CheckInResult = z.infer<typeof checkInResultSchema>
