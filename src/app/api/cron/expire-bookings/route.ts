import { isAuthorizedCron } from "@/lib/cron-auth"
import { errorText, logPayment } from "@/lib/payment-log"
import { getPayOS, settlePayment } from "@/lib/payos"
import { createAdminClient } from "@/lib/supabase/admin"

/** A pending booking older than this (and with no live PayOS link) is abandoned. */
const MAX_PENDING_MINUTES = 30
const BATCH = 50

/**
 * Vercel Cron (see vercel.json) → cancels abandoned pending bookings and
 * returns their tickets to stock. Protected by `Authorization: Bearer $CRON_SECRET`.
 * For each candidate: ask PayOS first. PAID → leave (confirmed by settlePayment),
 * UNDERPAID/PROCESSING → skip and log, PENDING → cancel the PayOS link, then
 * `expire_booking` (service_role RPC) cancels the booking + releases stock.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = createAdminClient()
  const now = Date.now()
  const createdBefore = new Date(now - MAX_PENDING_MINUTES * 60_000).toISOString()
  const { data: candidates, error } = await admin
    .from("bookings")
    .select("id, payment_order_code, payment_expires_at")
    .eq("status", "pending")
    .lt("created_at", createdBefore)
    .or(`payment_expires_at.is.null,payment_expires_at.lt.${new Date(now).toISOString()}`)
    .order("created_at", { ascending: true })
    .limit(BATCH)
  if (error) {
    console.error("[cron] expire-bookings query failed:", error.message)
    return Response.json({ error: "Query failed" }, { status: 500 })
  }

  const summary = { checked: candidates.length, expired: 0, skipped: 0, failed: 0 }

  for (const b of candidates) {
    try {
      if (b.payment_order_code) {
        const status = await settlePayment(b.payment_order_code, "cron", b.id)
        if (status === "PAID" || status === "UNDERPAID" || status === "PROCESSING") {
          summary.skipped++
          if (status !== "PAID") {
            await logPayment({
              source: "cron",
              result: "EXPIRE_SKIPPED",
              bookingId: b.id,
              orderCode: b.payment_order_code,
              message: `PayOS ${status}: không tự huỷ`,
            })
          }
          continue
        }
        if (status === "PENDING") {
          await getPayOS().paymentRequests.cancel(b.payment_order_code, "Đơn quá hạn")
        }
      }

      const { data, error: rpcError } = await admin.rpc("expire_booking", {
        p_booking_id: b.id,
        p_expected_order_code: b.payment_order_code,
      })
      if (rpcError) throw new Error(rpcError.message)
      if (data === "EXPIRED") {
        summary.expired++
        await logPayment({
          source: "cron",
          result: "EXPIRED",
          bookingId: b.id,
          orderCode: b.payment_order_code,
          message: "Tự huỷ đơn quá hạn, vé đã trả về kho",
        })
      } else {
        // NOT_PENDING (paid/cancelled meanwhile) or CHANGED (buyer created a new link).
        summary.skipped++
        if (data === "CHANGED") {
          await logPayment({
            source: "cron",
            result: "EXPIRE_SKIPPED",
            bookingId: b.id,
            orderCode: b.payment_order_code,
            message: "Link thanh toán đã đổi trong lúc xử lý: không huỷ",
          })
        }
      }
    } catch (err) {
      summary.failed++
      await logPayment({
        source: "cron",
        result: "ERROR",
        bookingId: b.id,
        orderCode: b.payment_order_code,
        message: `expire: ${errorText(err)}`,
      })
    }
  }

  return Response.json(summary)
}
