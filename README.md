# Ticko — Event Booking Platform + AI Chatbot

Next.js 16 (App Router, Cache Components) · Tailwind v4 + shadcn/ui · Supabase · Vercel AI SDK v7 + Gemini.
Kiến trúc & quy tắc: xem [`docs/`](./docs/README.md).

## Chạy local

```bash
npm install
cp .env.example .env.local          # điền URL + key từ Supabase Cloud (Project Settings → API)
npm run dev
```

Dự án dùng **Supabase Cloud** — không cần Docker Desktop.

### Tạo database trên Supabase Cloud

**Cách 1 — SQL Editor (không cần CLI):** tạo project trên supabase.com, mở SQL Editor, chạy lần lượt
`supabase/migrations/*.sql` (theo thứ tự tên file) rồi `supabase/seed.sql` (dữ liệu mẫu, tuỳ chọn).

**Cách 2 — Supabase CLI (kết nối tới project cloud):**

```bash
npm run db:login                    # đăng nhập Supabase (mở trình duyệt)
npm run db:link -- --project-ref <project-ref>   # project-ref nằm trong URL dashboard
npm run db:push                     # đẩy migration mới lên cloud
npm run db:seed                     # đẩy migration + chạy seed.sql (chỉ chạy 1 lần, tránh trùng dữ liệu)
npm run db:types                    # sinh lại src/types/database.types.ts từ schema trên cloud
```

### Tạo tài khoản admin
Đăng ký một tài khoản trên web, sau đó chạy trong SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## Thanh toán PayOS

1. Đăng ký tại [my.payos.vn](https://my.payos.vn), liên kết tài khoản ngân hàng (tiền chuyển khoản về thẳng tài khoản này), tạo **Kênh thanh toán** và lấy `Client ID`, `API Key`, `Checksum Key`.
2. Điền vào `.env.local`: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API Keys), rồi khởi động lại `npm run dev`.
3. Chạy migration `supabase/migrations/20261205000002_payos.sql` (`npm run db:push` hoặc SQL Editor).
4. **Webhook** (khuyến nghị): trong kênh thanh toán PayOS, đặt Webhook URL là `https://<domain>/api/payos/webhook`. Khi chạy local, dùng tunnel HTTPS (vd. `ngrok http 3000`) để PayOS gọi được tới máy bạn.

Luồng: Đặt vé → giữ vé (`pending`) → chuyển sang trang QR của PayOS → khi tiền về, webhook (hoặc lúc người mua quay lại trang *Vé của tôi*, server hỏi trực tiếp PayOS) gọi `confirm_booking_payment` → `paid` + mã QR vé. Trình duyệt không bao giờ tự đánh dấu đã thanh toán được. Link thanh toán hết hạn sau 15 phút; bấm *Thanh toán* lại sẽ tạo link mới.

### Cập nhật database khi có migration mới
Mỗi file mới trong `supabase/migrations/` phải được chạy trên Supabase Cloud (`npm run db:push`, hoặc dán nội dung vào SQL Editor). Ví dụ trang admin cần `20261209000000_admin_payment_logs.sql`.

## Cấu trúc chính

| Đường dẫn | Vai trò |
|---|---|
| `supabase/migrations/` | Bảng, RLS, RPC `create_booking` (khoá dòng `FOR UPDATE` → chống overselling), `cancel_booking`, `confirm_booking_payment` (chỉ service_role) |
| `src/proxy.ts` + `src/lib/supabase/middleware.ts` | Refresh session, chặn `/my-tickets`, `/admin` khi chưa đăng nhập (Next 16 đổi `middleware` → `proxy`) |
| `src/lib/supabase/{client,server}.ts` | Supabase client cho browser / server |
| `src/lib/data/events.ts` | Truy vấn đọc (dùng chung cho page và AI tools) |
| `src/actions/` | Server Actions: auth, CRUD sự kiện/hạng vé (admin), đặt vé/thanh toán/huỷ |
| `src/lib/validations/` | Zod schema cho form + action |
| `src/lib/ai/{tools,prompts}.ts` | Tools `searchEvents`, `getEventDetails`, `getMyBookings` + system prompt chống bịa đặt |
| `src/app/api/chat/route.ts` | Endpoint streaming cho chatbot |
| `src/lib/payos.ts` + `src/app/api/payos/webhook/route.ts` | Tạo link thanh toán PayOS, nhận webhook (kiểm tra chữ ký) |
| `src/lib/payment-log.ts` | Ghi mọi bước thanh toán vào bảng `payment_logs` (xem tại `/admin/logs`) |
| `src/app/admin/` | Quản trị: tổng quan, sự kiện + hạng vé, đơn hàng, log thanh toán |
| `src/app/(main)/payment-history/` | Lịch sử thanh toán của người dùng |
| `src/components/chatbot/` | `ChatWidget`, `ChatMessage` |

| `src/app/api/cron/expire-bookings/` + `vercel.json` | Cron tự huỷ đơn pending quá hạn (cần `CRON_SECRET`) |
| `src/lib/email.ts` | Email vé sau thanh toán (Resend: `RESEND_API_KEY`, `EMAIL_FROM`) |
| `src/lib/__tests__/`, `.github/workflows/ci.yml` | Vitest (`npm test`) và CI lint/typecheck/test/build |

## Ghi chú
- Với Cache Components, mọi component đọc `cookies()`/Supabase phải nằm trong `<Suspense>`.
- `next.config.ts` cho phép ảnh banner từ mọi host HTTPS; hãy thu hẹp `remotePatterns` khi lên production.
