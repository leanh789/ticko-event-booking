import "server-only"

import { io } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { matchesKeyword } from "@/lib/text"
import type { EventSearchInput } from "@/lib/validations/event"
import type { BookingWithDetails, Event, EventWithTickets } from "@/types"

/** Page size of the public events list. */
export const EVENTS_PAGE_SIZE = 12

/**
 * Published, upcoming events (RLS also restricts non-admins to published).
 * The keyword is matched in JS, accent-insensitively ("ha noi" finds "Hà Nội"),
 * so no DB extension/migration is needed. Returns the requested page plus the
 * total number of matches.
 */
export async function searchEventsPage(
  filters: EventSearchInput = {},
  page = 1,
  pageSize = EVENTS_PAGE_SIZE,
): Promise<{ events: EventWithTickets[]; total: number }> {
  const supabase = await createClient()
  // "Now" must be read at request time, never baked into a prerender.
  await io()

  let query = supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("status", "published")
    .gte("end_time", new Date().toISOString())
    .order("start_time", { ascending: true })

  if (filters.category) query = query.eq("category", filters.category)
  if (filters.date) {
    const dayStart = new Date(`${filters.date}T00:00:00+07:00`)
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
    query = query.lt("start_time", dayEnd.toISOString()).gte("end_time", dayStart.toISOString())
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)

  const keyword = filters.keyword?.trim()
  const matched = keyword
    ? data.filter((e) => matchesKeyword([e.title, e.description, e.location], keyword))
    : data
  const start = (page - 1) * pageSize
  return { events: matched.slice(start, start + pageSize), total: matched.length }
}

/** First `limit` upcoming events matching the filters (used by the chatbot). */
export async function searchEvents(
  filters: EventSearchInput = {},
  limit = 24,
): Promise<EventWithTickets[]> {
  const { events } = await searchEventsPage(filters, 1, limit)
  return events
}

export async function getEventBySlug(slug: string): Promise<EventWithTickets | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("slug", slug)
    .order("price", { referencedTable: "ticket_types", ascending: true })
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

export async function getEventById(id: string): Promise<EventWithTickets | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("id", id)
    .order("price", { referencedTable: "ticket_types", ascending: true })
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

/** Admin listing: all events of every status (RLS lets only admins see drafts). */
export async function listAllEvents(): Promise<EventWithTickets[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .select("*, ticket_types(*)")
    .order("start_time", { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

export async function listCategories(): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .select("category")
    .eq("status", "published")
  if (error) throw new Error(error.message)
  return [...new Set(data.map((e: Pick<Event, "category">) => e.category))].sort()
}

export async function getMyBookings(): Promise<BookingWithDetails[]> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims?.sub
  if (!userId) return []

  const { data, error } = await supabase
    .from("bookings")
    .select(
      "*, events(title, slug, location, start_time, banner_url), booking_items(*, ticket_types(name))",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data
}
