// Registers the PayOS webhook URL for the payment channel in .env.local.
// Usage: npm run payos:webhook -- https://your-domain/api/payos/webhook
// PayOS immediately POSTs a test payload to the URL, so the app must be
// running and reachable there (e.g. through `ngrok http 3000`).
import { PayOS } from "@payos/node"

const url = process.argv[2]
if (!url || !/^https:\/\/.+\/api\/payos\/webhook$/.test(url)) {
  console.error("Cách dùng: npm run payos:webhook -- https://<domain>/api/payos/webhook")
  process.exit(1)
}

const { PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY } = process.env
if (!PAYOS_CLIENT_ID || !PAYOS_API_KEY || !PAYOS_CHECKSUM_KEY) {
  console.error("Thiếu PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY trong .env.local")
  process.exit(1)
}

const payos = new PayOS({
  clientId: PAYOS_CLIENT_ID,
  apiKey: PAYOS_API_KEY,
  checksumKey: PAYOS_CHECKSUM_KEY,
  logLevel: "off",
})

try {
  const res = await payos.webhooks.confirm(url)
  console.log(`✓ Đã đăng ký webhook: ${res.webhookUrl}`)
  console.log(`  Kênh: ${res.name} — TK ${res.accountNumber} (${res.accountName})`)
} catch (err) {
  console.error("✗ PayOS từ chối webhook URL:", err instanceof Error ? err.message : err)
  console.error("  Kiểm tra: app đang chạy, URL mở được từ internet, và key PayOS đúng.")
  process.exit(1)
}
