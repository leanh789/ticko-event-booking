import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"

export const PAYMENT_LOG_SOURCES = ["webhook", "return", "manual", "admin", "checkout", "cancel", "cron"] as const
export type PaymentLogSource = (typeof PAYMENT_LOG_SOURCES)[number]

export type PaymentLogEntry = {
  source: PaymentLogSource
  result: string
  bookingId?: string | null
  orderCode?: number | null
  amount?: number | null
  reference?: string | null
  message?: string | null
}

/**
 * Persists one payment event to `payment_logs` (viewable in /admin/logs) and
 * mirrors it to the server console (Vercel → Logs). Best-effort: a logging
 * failure must never break a payment flow, so errors are swallowed.
 */
export async function logPayment(entry: PaymentLogEntry): Promise<void> {
  const line = [
    `[payos] ${entry.source}`,
    entry.orderCode ? `order=${entry.orderCode}` : null,
    entry.amount != null ? `amount=${entry.amount}` : null,
    entry.reference ? `ref=${entry.reference}` : null,
    `→ ${entry.result}`,
    entry.message ? `(${entry.message})` : null,
  ]
    .filter(Boolean)
    .join(" ")
  console.info(line)

  try {
    const { error } = await createAdminClient()
      .from("payment_logs")
      .insert({
        source: entry.source,
        result: entry.result,
        booking_id: entry.bookingId ?? null,
        order_code: entry.orderCode ?? null,
        amount: entry.amount ?? null,
        reference: entry.reference ?? null,
        message: entry.message?.slice(0, 500) ?? null,
      })
    if (error) console.error("[payos] could not write payment_logs:", error.message)
  } catch (err) {
    console.error("[payos] could not write payment_logs:", err)
  }
}

/** Short, log-friendly text for an unknown error. */
export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}
