import "server-only"

import { createClient } from "@/lib/supabase/server"
import type { AdminBooking, BookingStatus, PaymentLog } from "@/types"

// Admin reads go through the normal (cookie) client: RLS policies grant
// admins read access via public.is_admin(), so no service_role key is used.

const ADMIN_BOOKING_SELECT =
  "*, events(title, slug, start_time), profiles(full_name), booking_items(quantity, ticket_types(name))"

/** Problem results: money may have arrived without a ticket being issued. */
export const LOG_PROBLEM_RESULTS = ["ERROR", "BOOKING_CANCELLED", "AMOUNT_MISMATCH"] as const

export async function getAdminOverview() {
  const supabase = await createClient()

  const [events, paid, pending, recentBookings, recentLogs, problems] = await Promise.all([
    supabase.from("events").select("status"),
    supabase.from("bookings").select("total_amount, booking_items(quantity)").eq("status", "paid"),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("bookings").select(ADMIN_BOOKING_SELECT).order("created_at", { ascending: false }).limit(6),
    supabase.from("payment_logs").select("*").order("created_at", { ascending: false }).limit(6),
    supabase
      .from("payment_logs")
      .select("id", { count: "exact", head: true })
      .in("result", [...LOG_PROBLEM_RESULTS]),
  ])

  for (const r of [events, paid, pending, recentBookings, recentLogs, problems]) {
    if (r.error) throw new Error(r.error.message)
  }

  const paidRows = paid.data ?? []
  return {
    eventCount: events.data?.length ?? 0,
    publishedCount: events.data?.filter((e) => e.status === "published").length ?? 0,
    revenue: paidRows.reduce((s, b) => s + Number(b.total_amount), 0),
    paidCount: paidRows.length,
    ticketsSold: paidRows.reduce((s, b) => s + b.booking_items.reduce((n, i) => n + i.quantity, 0), 0),
    pendingCount: pending.count ?? 0,
    problemCount: problems.count ?? 0,
    recentBookings: (recentBookings.data ?? []) as AdminBooking[],
    recentLogs: (recentLogs.data ?? []) as PaymentLog[],
  }
}

export async function listBookingsAdmin(filters: {
  status?: BookingStatus
  orderCode?: number
}): Promise<AdminBooking[]> {
  const supabase = await createClient()
  let query = supabase.from("bookings").select(ADMIN_BOOKING_SELECT)
  if (filters.status) query = query.eq("status", filters.status)
  if (filters.orderCode) query = query.eq("payment_order_code", filters.orderCode)

  const { data, error } = await query.order("created_at", { ascending: false }).limit(200)
  if (error) throw new Error(error.message)
  return data as AdminBooking[]
}

export async function listPaymentLogs(filters: {
  source?: string
  problemsOnly?: boolean
  orderCode?: number
}): Promise<PaymentLog[]> {
  const supabase = await createClient()
  let query = supabase.from("payment_logs").select("*")
  if (filters.source) query = query.eq("source", filters.source)
  if (filters.problemsOnly) query = query.in("result", [...LOG_PROBLEM_RESULTS])
  if (filters.orderCode) query = query.eq("order_code", filters.orderCode)

  const { data, error } = await query.order("created_at", { ascending: false }).limit(300)
  if (error) throw new Error(error.message)
  return data
}
