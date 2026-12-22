export type TicketEmailData = {
  buyerName: string | null
  eventTitle: string
  eventLocation: string
  eventStart: string
  items: { name: string; quantity: number }[]
  totalAmount: number
  qrCode: string
  ticketsUrl: string
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** HTML + text bodies of the ticket email. `qrCid` = Content-ID of the inline QR image. */
export function buildTicketEmail(d: TicketEmailData, qrCid: string): { subject: string; html: string; text: string } {
  const when = new Date(d.eventStart).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
  const money = `${Math.round(d.totalAmount).toLocaleString("vi-VN")}đ`
  const items = d.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")
  const subject = `Vé của bạn: ${d.eventTitle}`

  const html = `<!doctype html><html lang="vi"><body style="font-family:Arial,sans-serif;color:#111;max-width:520px;margin:0 auto;padding:16px">
<h2 style="margin:0 0 8px">Thanh toán thành công 🎟️</h2>
<p>Xin chào ${escapeHtml(d.buyerName ?? "bạn")}, đây là vé của bạn cho <strong>${escapeHtml(d.eventTitle)}</strong>.</p>
<p>📍 ${escapeHtml(d.eventLocation)}<br>🕒 ${escapeHtml(when)}<br>🎫 ${escapeHtml(items)}<br>💰 ${escapeHtml(money)}</p>
<p style="text-align:center"><img src="cid:${escapeHtml(qrCid)}" alt="Mã QR vé" width="220" height="220"></p>
<p style="text-align:center;font-family:monospace;font-size:12px">${escapeHtml(d.qrCode)}</p>
<p>Đưa mã QR này tại cổng soát vé. Bạn cũng có thể xem vé tại <a href="${escapeHtml(d.ticketsUrl)}">Vé của tôi</a>.</p>
</body></html>`

  const text = [
    `Thanh toán thành công. Vé của bạn cho ${d.eventTitle}`,
    `Địa điểm: ${d.eventLocation}`,
    `Thời gian: ${when}`,
    `Vé: ${items}`,
    `Tổng: ${money}`,
    `Mã vé: ${d.qrCode}`,
    `Xem vé: ${d.ticketsUrl}`,
  ].join("\n")

  return { subject, html, text }
}
