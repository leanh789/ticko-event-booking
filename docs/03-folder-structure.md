[← Mục lục](./README.md)

# Cấu trúc thư mục (Folder Structure)

```text
src/
├── proxy.ts                       # (Next 16 "middleware") refresh session, chặn route cần đăng nhập
├── app/
│   ├── robots.ts, sitemap.ts      # SEO: robots.txt, sitemap.xml
│   ├── (auth)/                    # /login, /register
│   ├── (main)/                    # Trang người dùng (có Navbar, Footer, ChatWidget)
│   │   ├── page.tsx               # Trang chủ
│   │   ├── events/                # /events (tìm kiếm), /events/[slug] (chi tiết + chọn vé)
│   │   ├── my-tickets/            # Vé của tôi: đơn chờ thanh toán + vé đã thanh toán (QR)
│   │   └── payment-history/       # Lịch sử thanh toán: giao dịch thành công / đơn đã huỷ
│   ├── admin/                     # Chỉ admin (requireAdmin)
│   │   ├── page.tsx               # Tổng quan: doanh thu thật, vé đã bán, đơn chờ, sự cố
│   │   ├── events/                # Danh sách, thêm (/new), sửa + xoá + quản lý hạng vé (/[id])
│   │   ├── bookings/              # Tất cả đơn hàng, lọc trạng thái, tìm mã PayOS, "Kiểm tra PayOS"
│   │   ├── checkin/               # Soát vé: nhập/quét mã QR, đánh dấu đã sử dụng
│   └── logs/                  # Log thanh toán (payment_logs), lọc nguồn / sự cố / mã đơn
│   └── api/
│       ├── chat/route.ts          # Streaming AI chatbot (model dự phòng khi quá tải)
│       ├── cron/expire-bookings/route.ts # Cron: tự huỷ đơn pending quá hạn (Bearer CRON_SECRET)
│       └── payos/webhook/route.ts # Nhận webhook PayOS (POST, kiểm tra chữ ký)
├── actions/                       # Server Actions
│   ├── auth.ts                    # login, register, logout
│   ├── booking.ts                 # createBooking, startPayment, syncPayment, cancelBooking
│   ├── events.ts                  # CRUD sự kiện + hạng vé (admin)
│   └── admin.ts                   # adminCheckPayment, checkInTicket
├── components/
│   ├── ui/                        # shadcn/ui
│   ├── shared/                    # Navbar, Footer, EventCard, Logo, ThemeToggle
│   ├── events/                    # TicketSelector, BookingActions, PaymentReturn, AccountTabs…
│   ├── admin/                     # AdminNav, EventForm, TicketTypeManager, CheckPaymentButton, status-badges
│   ├── auth/                      # AuthForm
│   └── chatbot/                   # ChatWidget, ChatMessage
├── lib/
│   ├── supabase/                  # client.ts, server.ts, middleware.ts, admin.ts (service role)
│   ├── data/                      # events.ts (truy vấn dùng chung page + AI tools), admin.ts
│   ├── ai/                        # tools.ts, prompts.ts
│   ├── validations/               # Zod schema: auth, booking, event
│   ├── payos.ts                   # getPayOS, confirmPayment, settlePayment
│   ├── text.ts, pagination.ts     # chuẩn hoá tiếng Việt không dấu; phân trang ?page=
│   ├── email.ts, email-template.ts # gửi email vé (Resend), dựng nội dung
│   ├── event-exists.ts            # proxy kiểm tra slug để trả 404 thật
│   ├── cron-auth.ts, payos-sample.ts, site.ts
│   ├── __tests__/                 # Vitest
│   ├── payment-log.ts             # logPayment → payment_logs + console
│   ├── auth.ts                    # getCurrentUser, requireUser, requireAdmin
│   ├── format.ts                  # định dạng tiền, ngày giờ (Asia/Ho_Chi_Minh)
│   ├── theme-script.ts            # script inline đặt theme trước khi trang hiện (dùng ở app/layout.tsx)
│   └── theme.ts                   # hook useTheme() (client): theme đang hiện + chế độ đã chọn (light/dark/system)
└── types/                         # database.types.ts (Supabase) + index.ts (type dẫn xuất)
docs/                              # Tài liệu kiến trúc & quy tắc (mục lục: docs/README.md)
scripts/payos-webhook.mjs          # npm run payos:webhook -- <url>: đăng ký Webhook URL với PayOS
vercel.json                        # Cron 1 lần/ngày (03:00 UTC, giới hạn gói Hobby) gọi /api/cron/expire-bookings
vitest.config.ts, .github/workflows/ci.yml
supabase/migrations/, seed.sql     # Schema, RLS, RPC, dữ liệu mẫu
```
