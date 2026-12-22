import "server-only"

import { PayOS, type PaymentLinkStatus } from "@payos/node"

import { sendTicketEmail } from "@/lib/email"
import { logPayment, type PaymentLogSource } from "@/lib/payment-log"
import { createAdminClient } from "@/lib/supabase/admin"

let client: PayOS | undefined

/** Lazily created so a missing key only breaks payments, not the whole app. */
export function getPayOS(): PayOS {
  if (client) return client
  const clientId = process.env.PAYOS_CLIENT_ID
  const apiKey = process.env.PAYOS_API_KEY
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY
  if (!clientId || !apiKey || !checksumKey) {
    throw new Error("Missing PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY")
  }
  client = new PayOS({ clientId, apiKey, checksumKey, logLevel: "off" })
  return client
}

/** How long a PayOS checkout link (and its QR) stays valid. */
export const PAYMENT_LINK_TTL_MINUTES = 15

export type ConfirmResult =
  | "PAID"
  | "ALREADY_PAID"
  | "NOT_FOUND"
  | "BOOKING_CANCELLED"
  | "AMOUNT_MISMATCH"

/**
 * Marks the booking behind a PayOS order as paid. Call ONLY with data that
 * came from PayOS itself (verified webhook or PayOS API lookup).
 */
export async function confirmPayment(
  orderCode: number,
  amount: number,
  reference: string,
): Promise<ConfirmResult> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("confirm_booking_payment", {
    p_order_code: orderCode,
    p_amount: amount,
    p_reference: reference,
  })
  if (error) throw new Error(`confirm_booking_payment failed: ${error.message}`)

  const result = data as ConfirmResult
  if (result === "BOOKING_CANCELLED" || result === "AMOUNT_MISMATCH") {
    // Money received but booking not fulfilled → needs manual refund / review.
    console.error(`[payos] order ${orderCode}: ${result} (amount ${amount}, ref ${reference})`)
  }
  // Email the ticket only on the transition to paid (never for ALREADY_PAID duplicates).
  if (result === "PAID") await sendTicketEmail(orderCode)
  return result
}

/**
 * Asks PayOS for the real status of an order and, if the money arrived,
 * marks the booking paid. Never trusts anything the browser sends.
 * Every check is written to payment_logs with its source.
 */
export async function settlePayment(
  orderCode: number,
  source: PaymentLogSource,
  bookingId?: string,
): Promise<PaymentLinkStatus> {
  const link = await getPayOS().paymentRequests.get(orderCode)

  if (link.status === "PAID") {
    const reference = link.transactions.at(-1)?.reference ?? link.id
    const result = await confirmPayment(orderCode, link.amountPaid, reference)
    await logPayment({ source, result, bookingId, orderCode, amount: link.amountPaid, reference })
  } else {
    await logPayment({ source, result: `PAYOS_${link.status}`, bookingId, orderCode, amount: link.amount })
  }
  return link.status
}
