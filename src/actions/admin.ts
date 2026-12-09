"use server"

import { revalidatePath } from "next/cache"

import { requireAdmin } from "@/lib/auth"
import { errorText, logPayment } from "@/lib/payment-log"
import { settlePayment } from "@/lib/payos"
import { createClient } from "@/lib/supabase/server"
import { bookingIdSchema } from "@/lib/validations/booking"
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
