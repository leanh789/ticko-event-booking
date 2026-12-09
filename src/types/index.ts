import type { Enums, Tables } from "./database.types"

export type Profile = Tables<"profiles">
export type Event = Tables<"events">
export type TicketType = Tables<"ticket_types">
export type Booking = Tables<"bookings">
export type BookingItem = Tables<"booking_items">

export type EventStatus = Enums<"event_status">
export type BookingStatus = Enums<"booking_status">
export type UserRole = Enums<"user_role">

export type EventWithTickets = Event & { ticket_types: TicketType[] }

export type BookingWithDetails = Booking & {
  events: Pick<Event, "title" | "slug" | "location" | "start_time" | "banner_url"> | null
  booking_items: (BookingItem & {
    ticket_types: Pick<TicketType, "name"> | null
  })[]
}

export type PaymentLog = Tables<"payment_logs">

/** Order row for the admin pages: who booked, which event, how many tickets. */
export type AdminBooking = Booking & {
  events: Pick<Event, "title" | "slug" | "start_time"> | null
  profiles: Pick<Profile, "full_name"> | null
  booking_items: { quantity: number; ticket_types: Pick<TicketType, "name"> | null }[]
}

/** Uniform result shape returned by every Server Action. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> }
