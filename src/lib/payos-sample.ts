/**
 * PayOS sends a fixed sample webhook when the webhook URL is registered
 * (orderCode 123, reference "TF230204212323"). It never matches a booking, so
 * it must not be reported as a NOT_FOUND problem in the admin logs.
 */
export const PAYOS_SAMPLE_ORDER_CODE = 123
export const PAYOS_SAMPLE_REFERENCE = "TF230204212323"

export function isPayosSampleWebhook(data: { orderCode: number; reference: string }): boolean {
  return data.orderCode === PAYOS_SAMPLE_ORDER_CODE || data.reference === PAYOS_SAMPLE_REFERENCE
}
