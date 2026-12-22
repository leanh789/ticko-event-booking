import "server-only"

import { PAGE_SIZE, pageRange } from "@/lib/pagination"
import { createClient } from "@/lib/supabase/server"
import type { AdminBooking, BookingStatus, PaymentLog } from "@/types"

// Admin reads go through the normal (cookie) client: RLS policies grant
// admins read access via public.is_admin(), so no service_role key is used.

const ADMIN_BOOKING_SELECT =
  "*, events(title, slug, start_time), profiles(full_name), booking_items(quantity, ticket_types(name))"

/**
 * Problem results: money may have arrived without a ticket being issued.
 * NOT_FOUND = PayOS reports a real payment with no matching booking (the PayOS
 * sample webhook is logged as SAMPLE instead, see payos-sample.ts).
 */
export const LOG_PROBLEM_RESULTS = ["ERROR", "NOT_FOUND", "BOOKING_CANCELLED", "AMOUNT_MISMATCH"] as const

const AGGREGATE_BATCH = 1000

type PaidRow = { total_amount: number; booking_items: { quantity: number }[] }

/** Reads EVERY paid booking (PostgREST caps one response at ~1000 rows). */
async function fetchAllPaid(supabase: Awaited<ReturnType<typeof createClient>>): Promise<PaidRow[]> {
  const rows: PaidRow[] = []
  for (let from = 0; ; from += AGGREGATE_BATCH) {
    const { data, error } = await supabase
      .from("bookings")
      .select("total_amount, booking_items(quantity)")
      .eq("status", "paid")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + AGGREGATE_BATCH - 1)
    if (error) throw new Error(error.message)
    rows.push(...data)
    if (data.length < AGGREGATE_BATCH) return rows
  }
}

export async function getAdminOverview() {
  const supabase = await createClient()

  const [events, paid, pending, recentBookings, recentLogs, problems] = await Promise.all([
    supabase.from("events").select("status"),
    fetchAllPaid(supabase),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("bookings").select(ADMIN_BOOKING_SELECT).order("created_at", { ascending: false }).limit(6),
    supabase.from("payment_logs").select("*").order("created_at", { ascending: false }).limit(6),
    supabase
      .from("payment_logs")
      .select("id", { count: "exact", head: true })
      .in("result", [...LOG_PROBLEM_RESULTS]),
  ])

  for (const r of [events, pending, recentBookings, recentLogs, problems]) {
    if (r.error) throw new Error(r.error.message)
  }

  const paidRows = paid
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
  page?: number
}): Promise<{ rows: AdminBooking[]; total: number; paidTotal: number }> {
  const supabase = await createClient()
  const { from, to } = pageRange(filters.page ?? 1)
  let query = supabase.from("bookings").select(ADMIN_BOOKING_SELECT, { count: "exact" })
  if (filters.status) query = query.eq("status", filters.status)
  if (filters.orderCode) query = query.eq("payment_order_code", filters.orderCode)

  // "Đã thu" covers every matching paid order, not just the current page.
  const sumPaid = async (): Promise<number> => {
    if (filters.status && filters.status !== "paid") return 0
    let sum = 0
    for (let start = 0; ; start += AGGREGATE_BATCH) {
      let q = supabase.from("bookings").select("total_amount").eq("status", "paid")
      if (filters.orderCode) q = q.eq("payment_order_code", filters.orderCode)
      const { data, error } = await q
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(start, start + AGGREGATE_BATCH - 1)
      if (error) throw new Error(error.message)
      sum += data.reduce((s, b) => s + Number(b.total_amount), 0)
      if (data.length < AGGREGATE_BATCH) return sum
    }
  }

  const [list, paidTotal] = await Promise.all([
    query.order("created_at", { ascending: false }).range(from, to),
    sumPaid(),
  ])
  if (list.error) throw new Error(list.error.message)
  return { rows: list.data as AdminBooking[], total: list.count ?? 0, paidTotal }
}

export async function listPaymentLogs(filters: {
  source?: string
  problemsOnly?: boolean
  orderCode?: number
  page?: number
}): Promise<{ rows: PaymentLog[]; total: number }> {
  const supabase = await createClient()
  const { from, to } = pageRange(filters.page ?? 1, PAGE_SIZE)
  let query = supabase.from("payment_logs").select("*", { count: "exact" })
  if (filters.source) query = query.eq("source", filters.source)
  if (filters.problemsOnly) query = query.in("result", [...LOG_PROBLEM_RESULTS])
  if (filters.orderCode) query = query.eq("order_code", filters.orderCode)

  const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to)
  if (error) throw new Error(error.message)
  return { rows: data, total: count ?? 0 }
}
