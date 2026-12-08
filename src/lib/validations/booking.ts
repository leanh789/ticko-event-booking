import { z } from "zod"

export const bookingSchema = z.object({
  eventId: z.guid(),
  items: z
    .array(
      z.object({
        ticketTypeId: z.guid(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Chọn ít nhất 1 vé")
    .max(10),
})

export type BookingInput = z.infer<typeof bookingSchema>

export const bookingIdSchema = z.guid()
