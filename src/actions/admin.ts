"use server"

import { revalidatePath } from "next/cache"

import { requireAdmin } from "@/lib/auth"
import { errorText, logPayment } from "@/lib/payment-log"
import { settlePayment } from "@/lib/payos"
import { createClient } from "@/lib/supabase/server"
import { bookingIdSchema } from "@/lib/validations/booking"
import { checkInResultSchema, qrCodeSchema, type CheckInResult } from "@/lib/validations/checkin"
import type { ActionResult, BookingStatus } from "@/types"

/**
 * Admin: re-check any pending booking with PayOS (e.g. a buyer says they
 * paid but the order is still pending). Confirms it if PayOS says PAID.
 */
export async function adminCheckPayment(
  bookingId: unknown,
): Promise<ActionResult<{ status: BookingStatus; payos: string | null }>> {
  await requireAdmin()
  const id = bookingIdSchema.safeParse(bookingId)
  if (!id.success) return { ok: false, error: "Mã đơn không hợp lệ" }

  const supabase = await createClient()
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, status, payment_order_code")
    .eq("id", id.data)
    .maybeSingle()
  if (error || !booking) return { ok: false, error: "Không tìm thấy đơn hàng" }

  if (booking.status !== "pending" || !booking.payment_order_code) {
    return { ok: true, data: { status: booking.status, payos: null } }
  }

  let payos: string
  try {
    payos = await settlePayment(booking.payment_order_code, "admin", booking.id)
  } catch (err) {
    await logPayment({
      source: "admin",
      result: "ERROR",
      bookingId: booking.id,
      orderCode: booking.payment_order_code,
      message: errorText(err),
    })
    return { ok: false, error: "Không kiểm tra được với PayOS, xem chi tiết ở Log thanh toán" }
  }

  const { data } = await supabase.from("bookings").select("status").eq("id", booking.id).single()
  revalidatePath("/admin", "layout")
  return { ok: true, data: { status: data?.status ?? booking.status, payos } }
}

/**
 * Admin: check a ticket in at the door. The `check_in_booking` RPC re-checks
 * is_admin() and marks the ticket used with one atomic UPDATE, so scanning the
 * same QR twice (even concurrently) lets only the first one through.
 */
export async function checkInTicket(qrCode: unknown): Promise<ActionResult<CheckInResult>> {
  await requireAdmin()
  const qr = qrCodeSchema.safeParse(qrCode)
  if (!qr.success) return { ok: false, error: "Mã QR không hợp lệ" }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("check_in_booking", { p_qr_code: qr.data })
  if (error) return { ok: false, error: "Không soát được vé, vui lòng thử lại" }

  const parsed = checkInResultSchema.safeParse(data)
  if (!parsed.success || parsed.data.status === "FORBIDDEN") {
    return { ok: false, error: "Không soát được vé, vui lòng thử lại" }
  }
  revalidatePath("/admin", "layout")
  return { ok: true, data: parsed.data }
}
