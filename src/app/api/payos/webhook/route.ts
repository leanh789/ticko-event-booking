import { WebhookError } from "@payos/node"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { confirmPayment, getPayOS } from "@/lib/payos"

// Envelope shape check only. `data` stays loose: the signature covers every
// field PayOS sends, so unknown keys must reach verify() untouched.
const webhookSchema = z.object({
  code: z.string(),
  desc: z.string(),
  success: z.boolean(),
  signature: z.string(),
  data: z.looseObject({
    orderCode: z.number(),
    amount: z.number(),
    description: z.string(),
    accountNumber: z.string(),
    reference: z.string(),
    transactionDateTime: z.string(),
    currency: z.string(),
    paymentLinkId: z.string(),
    code: z.string(),
    desc: z.string(),
  }),
})

/**
 * PayOS calls this after a transfer lands. Register its public HTTPS URL in
 * the PayOS dashboard (Kênh thanh toán → Webhook URL).
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = webhookSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: "Invalid payload" }, { status: 400 })

  let data
  try {
    // Checks the HMAC signature with PAYOS_CHECKSUM_KEY; only signed data is trusted.
    data = await getPayOS().webhooks.verify(parsed.data)
  } catch (err) {
    if (err instanceof WebhookError) {
      console.warn("[payos] webhook rejected: invalid signature")
      return Response.json({ error: "Invalid signature" }, { status: 400 })
    }
    console.error("[payos] webhook verify failed:", err)
    return Response.json({ error: "Server error" }, { status: 500 })
  }

  // PayOS sends a sample payload when the webhook URL is registered: it has
  // no matching booking, so confirmPayment returns NOT_FOUND and we still 200.
  if (data.code === "00") {
    try {
      const result = await confirmPayment(data.orderCode, data.amount, data.reference)
      console.info(
        `[payos] webhook order=${data.orderCode} amount=${data.amount} ref=${data.reference} → ${result}`,
      )
      if (result === "PAID") revalidatePath("/my-tickets")
    } catch (err) {
      console.error("[payos] webhook confirm failed:", err)
      // 5xx makes PayOS retry later.
      return Response.json({ error: "Server error" }, { status: 500 })
    }
  } else {
    console.info(`[payos] webhook order=${data.orderCode} code=${data.code} (${data.desc}) → ignored`)
  }

  return Response.json({ success: true })
}
