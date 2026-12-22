"use server"

import { randomInt } from "node:crypto"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { z } from "zod"

import { getCurrentUser } from "@/lib/auth"
import { errorText, logPayment } from "@/lib/payment-log"
import { confirmPayment, getPayOS, PAYMENT_LINK_TTL_MINUTES, settlePayment } from "@/lib/payos"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { bookingIdSchema, bookingSchema } from "@/lib/validations/booking"
import type { ActionResult, BookingStatus } from "@/types"

const RPC_ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "Bạn cần đăng nhập để đặt vé",
  EMPTY_CART: "Chọn ít nhất 1 vé",
  EVENT_NOT_AVAILABLE: "Sự kiện không còn mở bán",
  INVALID_QUANTITY: "Số lượng vé không hợp lệ",
  TICKET_TYPE_NOT_FOUND: "Hạng vé không tồn tại",
  BOOKING_NOT_PAYABLE: "Đơn hàng không thể thanh toán",
  BOOKING_NOT_CANCELLABLE: "Đơn hàng không thể huỷ",
}

function mapRpcError(message: string): string {
  if (message.startsWith("SOLD_OUT:")) {
    return `Hạng vé "${message.slice("SOLD_OUT:".length)}" không đủ số lượng còn lại`
  }
  return RPC_ERRORS[message] ?? "Đã có lỗi xảy ra, vui lòng thử lại"
}

/**
 * Creates a pending booking. Stock check + decrement happen atomically in
 * the `create_booking` Postgres function (row locks → no overselling).
 */
export async function createBooking(input: unknown): Promise<ActionResult<{ bookingId: string }>> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: RPC_ERRORS.NOT_AUTHENTICATED }

  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Dữ liệu đặt vé không hợp lệ" }

  // Merge duplicate ticket types to keep the RPC input canonical.
  const merged = new Map<string, number>()
  for (const item of parsed.data.items) {
    merged.set(item.ticketTypeId, (merged.get(item.ticketTypeId) ?? 0) + item.quantity)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("create_booking", {
    p_event_id: parsed.data.eventId,
    p_items: [...merged].map(([ticket_type_id, quantity]) => ({ ticket_type_id, quantity })),
  })
  if (error) return { ok: false, error: mapRpcError(error.message) }

  revalidatePath("/my-tickets")
  revalidatePath("/", "layout")
  return { ok: true, data: { bookingId: data } }
}

/** Loads one of the signed-in user's bookings (RLS + explicit owner check). */
async function getOwnBooking(bookingId: unknown) {
  const id = bookingIdSchema.safeParse(bookingId)
  if (!id.success) return { ok: false, error: "Mã đơn không hợp lệ" } as const

  const user = await getCurrentUser()
  if (!user) return { ok: false, error: RPC_ERRORS.NOT_AUTHENTICATED } as const

  const supabase = await createClient()
  const { data: booking, error } = await supabase
    .from("bookings")
    .select(
      "id, status, total_amount, payment_order_code, payment_checkout_url, payment_expires_at, events(title), booking_items(quantity, unit_price, ticket_types(name))",
    )
    .eq("id", id.data)
    .eq("user_id", user.id)
    .maybeSingle()
  if (error || !booking) return { ok: false, error: "Không tìm thấy đơn hàng" } as const

  return { ok: true, booking, supabase } as const
}

/** 13-digit ms timestamp + 3 random digits: unique, and < Number.MAX_SAFE_INTEGER. */
function newOrderCode(): number {
  return Number(`${Date.now()}${randomInt(0, 1000).toString().padStart(3, "0")}`)
}

async function appOrigin(): Promise<string> {
  const configured = process.env.APP_URL
  if (configured) return configured.replace(/\/$/, "")
  const h = await headers()
  return h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`
}

/**
 * Creates (or reuses) a PayOS checkout link for a pending booking.
 * Returns `checkoutUrl: null` when nothing needs paying (free tickets).
 */
export async function startPayment(
  bookingId: unknown,
): Promise<ActionResult<{ checkoutUrl: string | null }>> {
  const own = await getOwnBooking(bookingId)
  if (!own.ok) return { ok: false, error: own.error }
  const { booking } = own

  if (booking.status !== "pending") return { ok: false, error: RPC_ERRORS.BOOKING_NOT_PAYABLE }

  try {
    // Reuse a link that is still valid for at least another minute.
    if (
      booking.payment_checkout_url &&
      booking.payment_expires_at &&
      new Date(booking.payment_expires_at).getTime() - Date.now() > 60_000
    ) {
      return { ok: true, data: { checkoutUrl: booking.payment_checkout_url } }
    }

    // An older link exists: it may have been paid just before expiring.
    // Settle it first, and cancel it so it can't be paid after we replace it.
    if (booking.payment_order_code) {
      const status = await settlePayment(booking.payment_order_code, "checkout", booking.id)
      if (status === "PAID") {
        revalidatePath("/my-tickets")
        return { ok: true, data: { checkoutUrl: null } }
      }
      if (status === "UNDERPAID" || status === "PROCESSING") {
        // Money may be on its way into the old link: never replace it.
        await logPayment({
          source: "checkout",
          result: `BLOCKED_${status}`,
          bookingId: booking.id,
          orderCode: booking.payment_order_code,
          message: "Không tạo link mới vì link cũ đang có giao dịch chưa hoàn tất",
        })
        return {
          ok: false,
          error:
            status === "UNDERPAID"
              ? "Đơn này đã chuyển thiếu tiền nên chưa thể tạo link mới. Vui lòng liên hệ hỗ trợ để được xử lý."
              : "Giao dịch của đơn này đang được xử lý. Vui lòng đợi ít phút rồi kiểm tra lại, đừng thanh toán lại.",
        }
      }
      if (status === "PENDING") {
        await getPayOS().paymentRequests.cancel(booking.payment_order_code, "Tạo link thanh toán mới")
      }
    }

    const admin = createAdminClient()
    const orderCode = newOrderCode()
    const amount = Math.round(Number(booking.total_amount))

    if (amount <= 0) {
      await admin.from("bookings").update({ payment_order_code: orderCode }).eq("id", booking.id)
      const result = await confirmPayment(orderCode, 0, "FREE")
      await logPayment({ source: "checkout", result, bookingId: booking.id, orderCode, amount: 0, message: "Đơn miễn phí" })
      revalidatePath("/my-tickets")
      return { ok: true, data: { checkoutUrl: null } }
    }

    const origin = await appOrigin()
    const backUrl = `${origin}/my-tickets?booking=${booking.id}`
    const expiresAt = Math.floor(Date.now() / 1000) + PAYMENT_LINK_TTL_MINUTES * 60

    const link = await getPayOS().paymentRequests.create({
      orderCode,
      amount,
      // Bank transfer note: keep it ≤ 9 chars so every bank accepts it.
      description: `VE${orderCode % 10_000_000}`,
      items: booking.booking_items.map((i) => ({
        name: `${booking.events?.title ?? "Sự kiện"} - ${i.ticket_types?.name ?? "Vé"}`.slice(0, 100),
        quantity: i.quantity,
        price: Math.round(Number(i.unit_price)),
      })),
      returnUrl: backUrl,
      cancelUrl: backUrl,
      expiredAt: expiresAt,
    })

    // Only store the link if nobody replaced payment_order_code meanwhile
    // (two tabs / double click). Otherwise the loser must not leave a live link.
    let update = admin
      .from("bookings")
      .update({
        payment_order_code: orderCode,
        payment_link_id: link.paymentLinkId,
        payment_checkout_url: link.checkoutUrl,
        payment_expires_at: new Date(expiresAt * 1000).toISOString(),
      })
      .eq("id", booking.id)
      .eq("status", "pending")
    update = booking.payment_order_code
      ? update.eq("payment_order_code", booking.payment_order_code)
      : update.is("payment_order_code", null)
    const { data: saved, error } = await update.select("id")
    if (error || !saved || saved.length === 0) {
      await getPayOS().paymentRequests.cancel(orderCode, "Link bị thay thế").catch(() => undefined)
      if (error) throw new Error(error.message)
      return { ok: false, error: "Đơn hàng vừa được cập nhật ở nơi khác, vui lòng thử lại" }
    }

    await logPayment({ source: "checkout", result: "LINK_CREATED", bookingId: booking.id, orderCode, amount })
    return { ok: true, data: { checkoutUrl: link.checkoutUrl } }
  } catch (err) {
    await logPayment({
      source: "checkout",
      result: "ERROR",
      bookingId: booking.id,
      message: `Tạo link thanh toán thất bại: ${errorText(err)}`,
    })
    return { ok: false, error: "Không tạo được link thanh toán, vui lòng thử lại" }
  }
}

const syncSourceSchema = z.enum(["return", "manual"])

/**
 * Re-checks a booking's payment with PayOS.
 * `source`: "return" = automatic check after PayOS redirects back,
 * "manual" = the buyer pressed "Tôi đã chuyển khoản".
 */
export async function syncPayment(
  bookingId: unknown,
  source: unknown = "manual",
): Promise<ActionResult<{ status: BookingStatus }>> {
  const src = syncSourceSchema.safeParse(source)
  if (!src.success) return { ok: false, error: "Dữ liệu không hợp lệ" }

  const own = await getOwnBooking(bookingId)
  if (!own.ok) return { ok: false, error: own.error }
  const { booking, supabase } = own

  if (booking.status !== "pending" || !booking.payment_order_code) {
    return { ok: true, data: { status: booking.status } }
  }

  try {
    await settlePayment(booking.payment_order_code, src.data, booking.id)
  } catch (err) {
    await logPayment({
      source: src.data,
      result: "ERROR",
      bookingId: booking.id,
      orderCode: booking.payment_order_code,
      message: errorText(err),
    })
    return { ok: false, error: "Chưa kiểm tra được trạng thái thanh toán, vui lòng thử lại" }
  }

  const { data } = await supabase.from("bookings").select("status").eq("id", booking.id).single()
  revalidatePath("/my-tickets")
  return { ok: true, data: { status: data?.status ?? booking.status } }
}

export async function cancelBooking(bookingId: unknown): Promise<ActionResult> {
  const own = await getOwnBooking(bookingId)
  if (!own.ok) return { ok: false, error: own.error }
  const { booking, supabase } = own

  // Close the PayOS link first so the user can't pay after the tickets are released.
  if (booking.status === "pending" && booking.payment_order_code) {
    try {
      const status = await settlePayment(booking.payment_order_code, "cancel", booking.id)
      if (status === "PAID") {
        revalidatePath("/my-tickets")
        return { ok: false, error: "Đơn này đã được thanh toán nên không thể huỷ" }
      }
      if (status === "PENDING") {
        await getPayOS().paymentRequests.cancel(booking.payment_order_code, "Khách huỷ đơn")
      }
    } catch (err) {
      await logPayment({
        source: "cancel",
        result: "ERROR",
        bookingId: booking.id,
        orderCode: booking.payment_order_code,
        message: errorText(err),
      })
      return { ok: false, error: "Chưa kiểm tra được trạng thái thanh toán, vui lòng thử lại" }
    }
  }

  const { error } = await supabase.rpc("cancel_booking", { p_booking_id: booking.id })
  if (error) return { ok: false, error: mapRpcError(error.message) }
  if (booking.payment_order_code) {
    await logPayment({ source: "cancel", result: "CANCELLED", bookingId: booking.id, orderCode: booking.payment_order_code })
  }

  revalidatePath("/my-tickets")
  revalidatePath("/", "layout")
  return { ok: true, data: undefined }
}
