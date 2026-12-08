import "server-only"

import { io } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import type { EventSearchInput } from "@/lib/validations/event"
import type { BookingWithDetails, Event, EventWithTickets } from "@/types"

/** Escape characters that have meaning inside PostgREST `ilike` / `or` filters. */
function sanitizeKeyword(keyword: string) {
  return keyword.replace(/[%_,().*\\]/g, " ").trim()
}

/** Published, upcoming events (RLS also restricts non-admins to published). */
export async function searchEvents(
  filters: EventSearchInput = {},
  limit = 24,
): Promise<EventWithTickets[]> {
  const supabase = await createClient()
  // "Now" must be read at request time, never baked into a prerender.
  await io()

  let query = supabase
    .from("events")
    .select("*, ticket_types(*)")
    .eq("status", "published")
    .gte("end_time", new Date().toISOString())
    .order("start_time", { ascending: true })
    .limit(limit)

  const keyword = filters.keyword ? sanitizeKeyword(filters.keyword) : ""
  if (keyword) {
    query = query.or(
      `title.ilike.%${keyword}%,description.ilike.%${keyword}%,location.ilike.%${keyword}%`,
    )
  }
  if (filters.category) query = query.eq("category", filters.category)
  if (filters.date) {
    const dayStart = new Date(`${filters.date}T00:00:00+07:00`)
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
    query = query.lt("start_time", dayEnd.toISOString()).gte("end_time", dayStart.toISOString())
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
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
