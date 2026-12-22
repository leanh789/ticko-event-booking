import "server-only"

import QRCode from "qrcode"

import { buildTicketEmail } from "@/lib/email-template"
import { errorText } from "@/lib/payment-log"
import { getSiteUrl } from "@/lib/site"
import { createAdminClient } from "@/lib/supabase/admin"

const RESEND_URL = "https://api.resend.com/emails"

/**
 * Emails the ticket (QR code) once after a booking becomes paid.
 * - Silently skipped (console warn) when RESEND_API_KEY / EMAIL_FROM are unset.
 * - Deduplicated: `ticket_emailed_at` is claimed with an atomic conditional
 *   UPDATE before sending, and released again if sending fails.
 * - Never throws: email problems must not break the payment flow.
 */
export async function sendTicketEmail(orderCode: number): Promise<"SENT" | "SKIPPED" | "FAILED"> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!apiKey || !from) {
    console.warn("[email] RESEND_API_KEY / EMAIL_FROM not set: ticket email skipped")
    return "SKIPPED"
  }

  let bookingId: string | null = null
  const admin = createAdminClient()
  try {
    const { data: claimed, error: claimError } = await admin
      .from("bookings")
      .update({ ticket_emailed_at: new Date().toISOString() })
      .eq("payment_order_code", orderCode)
      .eq("status", "paid")
      .is("ticket_emailed_at", null)
      .select(
        "id, user_id, qr_code, total_amount, events(title, location, start_time), booking_items(quantity, ticket_types(name))",
      )
      .maybeSingle()
    if (claimError) throw new Error(claimError.message)
    if (!claimed || !claimed.qr_code) {
      if (claimed) await admin.from("bookings").update({ ticket_emailed_at: null }).eq("id", claimed.id)
      return "SKIPPED"
    }
    bookingId = claimed.id

    const [{ data: userData, error: userError }, { data: profile }] = await Promise.all([
      admin.auth.admin.getUserById(claimed.user_id),
      admin.from("profiles").select("full_name").eq("id", claimed.user_id).maybeSingle(),
    ])
    const to = userData.user?.email
    if (userError || !to) throw new Error(userError?.message ?? "buyer has no email")

    const qrPng = await QRCode.toBuffer(claimed.qr_code, { margin: 1, width: 440 })
    const mail = buildTicketEmail(
      {
        buyerName: profile?.full_name ?? null,
        eventTitle: claimed.events?.title ?? "Sự kiện",
        eventLocation: claimed.events?.location ?? "",
        eventStart: claimed.events?.start_time ?? new Date().toISOString(),
        items: claimed.booking_items.map((i) => ({ name: i.ticket_types?.name ?? "Vé", quantity: i.quantity })),
        totalAmount: Number(claimed.total_amount),
        qrCode: claimed.qr_code,
        ticketsUrl: `${getSiteUrl()}/my-tickets`,
      },
      "ticket-qr",
    )

    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        attachments: [
          { filename: "ve-qr.png", content: qrPng.toString("base64"), content_id: "ticket-qr" },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`)
    return "SENT"
  } catch (err) {
    console.error(`[email] ticket email for order ${orderCode} failed: ${errorText(err)}`)
    if (bookingId) {
      await admin.from("bookings").update({ ticket_emailed_at: null }).eq("id", bookingId)
    }
    return "FAILED"
  }
}
