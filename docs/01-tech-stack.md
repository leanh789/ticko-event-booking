[← Mục lục](./README.md)

# Tổng quan công nghệ (Tech Stack)

| Lớp | Công nghệ | Ghi chú |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, TypeScript, Turbopack) | Bật `cacheComponents` + `partialPrefetching`. `middleware` đổi tên thành **`proxy`** (`src/proxy.ts`). Đọc `node_modules/next/dist/docs/` trước khi viết code. |
| UI | **React 19.3**, Tailwind CSS v4, shadcn/ui (Base UI), lucide-react, sonner (toast) | Giao diện sáng/tối: class `dark` trên `<html>`, tự viết (không dùng `ThemeProvider` của next-themes). |
| Backend & DB | **Supabase Cloud** (PostgreSQL, Auth, RLS) qua `@supabase/ssr` | Không dùng Docker; migration đẩy bằng Supabase CLI hoặc SQL Editor. |
| AI Chatbot | **Vercel AI SDK v7** + Google Gemini (`@ai-sdk/google`) | Tool Calling truy vấn dữ liệu thật từ Supabase. |
| Thanh toán | **PayOS** (`@payos/node` v2): chuyển khoản QR ngân hàng | Webhook có chữ ký HMAC + kiểm tra lại khi khách quay về. Tiền về thẳng tài khoản ngân hàng liên kết với kênh PayOS. |
| Validation | Zod v4 + React Hook Form | |
| Hosting | **Vercel** | Push lên GitHub → Vercel tự build. |

## Biến môi trường

| Biến | Phạm vi | Dùng cho |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase client (bị RLS giới hạn) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Xác nhận thanh toán, ghi `payment_logs` (bỏ qua RLS) |
| `AI_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL` | Server-only | Gemini; model dự phòng (mặc định `gemini-3.1-flash-lite`) khi model chính quá tải |
| `CRON_SECRET` | Server-only | Bearer secret cho `/api/cron/expire-bookings` (Vercel Cron). Chưa đặt → route từ chối mọi request |
| `RESEND_API_KEY`, `EMAIL_FROM` | Server-only | Gửi email vé qua Resend. Chưa đặt → bỏ qua gửi mail (chỉ cảnh báo console) |

**Kiểm thử & CI:** Vitest (`npm test`, file `src/**/*.test.ts`); `.github/workflows/ci.yml` chạy `npm ci`, lint, typecheck, test, build cho mỗi pull request và push lên `master`.
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Server-only | Tạo link, tra cứu đơn, kiểm tra chữ ký webhook |
| `APP_URL` | Server-only, tuỳ chọn | Địa chỉ PayOS đưa khách về; bỏ trống thì dùng domain đang truy cập |
