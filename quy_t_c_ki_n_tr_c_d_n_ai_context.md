# 🎟️ Event Booking Platform + AI Chatbot Assistant (AI Context & Rules)

Tài liệu này định nghĩa kiến trúc hệ thống, cấu trúc cơ sở dữ liệu và các quy tắc lập trình bắt buộc cho dự án đặt vé sự kiện **Ticko** tích hợp trợ lý ảo AI và thanh toán PayOS.

> Cập nhật lần cuối: 09/12/2026. Production: https://ticko-event-booking.vercel.app

## 1. Tổng quan công nghệ (Tech Stack)

| Lớp | Công nghệ | Ghi chú |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, TypeScript, Turbopack) | Bật `cacheComponents` + `partialPrefetching`. `middleware` đổi tên thành **`proxy`** (`src/proxy.ts`). Đọc `node_modules/next/dist/docs/` trước khi viết code. |
| UI | **React 19.3**, Tailwind CSS v4, shadcn/ui (Base UI), lucide-react, sonner (toast) | Giao diện sáng/tối: class `dark` trên `<html>`, tự viết (không dùng `ThemeProvider` của next-themes). |
| Backend & DB | **Supabase Cloud** (PostgreSQL, Auth, RLS) qua `@supabase/ssr` | Không dùng Docker; migration đẩy bằng Supabase CLI hoặc SQL Editor. |
| AI Chatbot | **Vercel AI SDK v7** + Google Gemini (`@ai-sdk/google`) | Tool Calling truy vấn dữ liệu thật từ Supabase. |
| Thanh toán | **PayOS** (`@payos/node` v2): chuyển khoản QR ngân hàng | Webhook có chữ ký HMAC + kiểm tra lại khi khách quay về. Tiền về thẳng tài khoản ngân hàng liên kết với kênh PayOS. |
| Validation | Zod v4 + React Hook Form | |
| Hosting | **Vercel** | Push lên GitHub → Vercel tự build. |

### Biến môi trường

| Biến | Phạm vi | Dùng cho |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase client (bị RLS giới hạn) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Xác nhận thanh toán, ghi `payment_logs` (bỏ qua RLS) |
| `AI_API_KEY`, `AI_MODEL` | Server-only | Gemini |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Server-only | Tạo link, tra cứu đơn, kiểm tra chữ ký webhook |
| `APP_URL` | Server-only, tuỳ chọn | Địa chỉ PayOS đưa khách về; bỏ trống thì dùng domain đang truy cập |

## 2. Thiết kế Database (Supabase Schema)

Migrations trong `supabase/migrations/` (chạy theo thứ tự tên file):
`20261205000000_init.sql` → `20261205000001_grants.sql` → `20261205000002_payos.sql` → `20261209000000_admin_payment_logs.sql`.

1. **`profiles`** (mở rộng từ `auth.users`, tạo tự động bằng trigger khi đăng ký)
   * `id` (uuid, PK, ref `auth.users`), `full_name`, `avatar_url`, `role` (`user` | `admin`), `created_at`

2. **`events`**
   * `id` (uuid, PK), `title`, `slug` (unique), `description`, `location`, `start_time`, `end_time`
   * `banner_url`, `category`, `status` (`draft` | `published` | `cancelled`)

3. **`ticket_types`** (hạng vé của từng sự kiện)
   * `id` (uuid, PK), `event_id` (FK → `events.id`), `name`, `price` (numeric)
   * `total_quantity` (int), `available_quantity` (int)

4. **`bookings`** (đơn đặt vé)
   * `id` (uuid, PK), `user_id` (FK → `profiles.id`), `event_id` (FK → `events.id`)
   * `total_amount` (numeric), `status` (`pending` | `paid` | `cancelled`), `qr_code` (mã vé), `created_at`
   * Thanh toán PayOS: `payment_order_code` (bigint, unique, khớp `orderCode` của PayOS), `payment_link_id`, `payment_checkout_url`, `payment_expires_at`, `payment_reference` (mã giao dịch ngân hàng), `paid_at`

5. **`booking_items`** (chi tiết vé trong đơn)
   * `id` (uuid, PK), `booking_id` (FK → `bookings.id`), `ticket_type_id` (FK → `ticket_types.id`), `quantity`, `unit_price`

6. **`payment_logs`** (nhật ký thanh toán, xem tại `/admin/logs`)
   * `id` (bigint identity), `created_at`
   * `source`: `webhook` | `return` (khách quay lại trang) | `manual` (khách bấm kiểm tra) | `admin` | `checkout` (tạo link) | `cancel`
   * `booking_id`, `order_code`, `amount`, `reference`
   * `result`: `PAID` | `ALREADY_PAID` | `NOT_FOUND` | `BOOKING_CANCELLED` | `AMOUNT_MISMATCH` | `LINK_CREATED` | `CANCELLED` | `IGNORED` | `ERROR` | `PAYOS_<status>`
   * `message`
   * Chỉ server (service_role) được ghi; chỉ admin được đọc.

### RPC (PostgreSQL functions, `SECURITY DEFINER`)

| Hàm | Ai được gọi | Làm gì |
|---|---|---|
| `create_booking(p_event_id, p_items)` | authenticated | Tạo đơn `pending`, khoá dòng `ticket_types` (`FOR UPDATE`) rồi trừ `available_quantity` → chống overselling |
| `cancel_booking(p_booking_id)` | authenticated (chủ đơn) | Huỷ đơn `pending`, trả vé về kho |
| `confirm_booking_payment(p_order_code, p_amount, p_reference)` | **chỉ service_role** | Khoá đơn theo `payment_order_code`, kiểm tra trạng thái và số tiền, rồi chuyển `paid` + tạo `qr_code`. Idempotent |
| `update_ticket_type(p_id, p_name, p_price, p_total_quantity)` | admin (`is_admin()`) | Sửa hạng vé, dịch `available_quantity` theo cùng độ lệch, không cho tổng < số đã bán/giữ |
| `is_admin()` | anon, authenticated | Helper cho RLS |

## 3. Cấu trúc thư mục (Folder Structure)

```text
src/
├── proxy.ts                       # (Next 16 "middleware") refresh session, chặn route cần đăng nhập
├── app/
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
│   │   └── logs/                  # Log thanh toán (payment_logs), lọc nguồn / sự cố / mã đơn
│   └── api/
│       ├── chat/route.ts          # Streaming AI chatbot
│       └── payos/webhook/route.ts # Nhận webhook PayOS (POST, kiểm tra chữ ký)
├── actions/                       # Server Actions
│   ├── auth.ts                    # login, register, logout
│   ├── booking.ts                 # createBooking, startPayment, syncPayment, cancelBooking
│   ├── events.ts                  # CRUD sự kiện + hạng vé (admin)
│   └── admin.ts                   # adminCheckPayment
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
│   ├── payment-log.ts             # logPayment → payment_logs + console
│   ├── auth.ts                    # getCurrentUser, requireUser, requireAdmin
│   ├── format.ts                  # định dạng tiền, ngày giờ (Asia/Ho_Chi_Minh)
│   ├── theme-script.ts            # script inline đặt theme trước khi trang hiện (dùng ở app/layout.tsx)
│   └── theme.ts                   # hook useTheme() (client): theme đang hiện + chế độ đã chọn (light/dark/system)
└── types/                         # database.types.ts (Supabase) + index.ts (type dẫn xuất)
scripts/payos-webhook.mjs          # npm run payos:webhook -- <url>: đăng ký Webhook URL với PayOS
supabase/migrations/, seed.sql     # Schema, RLS, RPC, dữ liệu mẫu
```

## 4. Bộ Quy tắc Dự án (Project Rules)

### 4.1. Quy tắc Code & Next.js

* **Server Components làm mặc định:** Chỉ thêm `'use client'` khi component thực sự cần state, event listener hoặc browser API.
* **Mutations dùng Server Actions:** Thao tác tạo/sửa/xoá và đặt vé, thanh toán dùng Server Actions trong `src/actions/`. API Route chỉ dùng cho `/api/chat` (streaming) và `/api/payos/webhook` (bên thứ ba gọi vào).
* **Strict TypeScript:** Tuyệt đối không dùng `any`. Dùng type sinh từ Supabase CLI (`npm run db:types`). Khi thêm migration mà chưa sinh lại được, cập nhật `src/types/database.types.ts` bằng tay cho khớp.
* **Validation:** Mọi dữ liệu đầu vào từ Form, Server Actions, API, `searchParams` đều phải validate bằng `Zod`. ID dùng `z.guid()` (không dùng `z.uuid()` vì dữ liệu seed có ID không theo chuẩn RFC).
* **Cache Components (Next 16):**
  * Component đọc `cookies()`, `searchParams` hoặc dữ liệu Supabase phải nằm trong `<Suspense>`.
  * Đọc thời gian hoặc số ngẫu nhiên (`Date.now()`, `new Date()`) trong Server Component phải sau `await io()` (`next/cache`). `createClient()` phía server đã gọi `io()` sẵn.
  * Route mới cần `npx next typegen` (hoặc chạy `dev`) để có type `PageProps<"/route">`.
* **UI/UX:** Tailwind CSS + shadcn/ui, responsive mobile và desktop. Văn bản giao diện bằng tiếng Việt.
* **Sáng/tối (dark mode):**
  * Màu luôn dùng token (`bg-background`, `text-foreground`, `bg-muted`, `border`…). Token tối định nghĩa trong `.dark` ở `globals.css`.
  * Màu cố định (vd. `text-emerald-700`) phải kèm biến thể tối (`dark:text-emerald-400`).
  * Utility tự viết có màu cố định cần nhánh `:where(.dark) &` (xem `hero-panel`, `glass`).
  * Người dùng chọn **Sáng / Tối / Theo hệ thống** từ menu `ThemeToggle` bất cứ lúc nào. Sáng/Tối lưu ở `localStorage` (`theme`); "Theo hệ thống" xoá giá trị đã lưu để theo hệ điều hành. Không đọc theme bằng cookie ở server (sẽ làm mất static prerender).
  * Component cần biết theme dùng `useTheme()` từ `@/lib/theme`. Chỉ đổi icon thì dùng class `dark:` để tránh lệch hydration.

### 4.2. Quy tắc Bảo mật & Supabase

* **Bắt buộc bật RLS** trên mọi bảng:
  * `events` & `ticket_types`: ai cũng `SELECT` được sự kiện `published`; chỉ `admin` được `INSERT/UPDATE/DELETE`.
  * `bookings` & `booking_items`: user chỉ `SELECT`/`INSERT` đơn của mình; admin đọc được tất cả. Đổi trạng thái đơn chỉ qua RPC.
  * `payment_logs`: chỉ admin đọc; chỉ service_role ghi.
* **Không lộ khoá bí mật:** `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `PAYOS_*` chỉ dùng phía server, không bao giờ gắn tiền tố `NEXT_PUBLIC_`, không commit `.env.local`. File dùng service role phải `import "server-only"`.
* **Service role chỉ dùng khi bắt buộc:** chỉ trong `src/lib/supabase/admin.ts`, cho luồng thanh toán (webhook không có session) và ghi log. Trang admin đọc dữ liệu bằng client thường + RLS `is_admin()`.
* **Chống Overselling:** kiểm tra và trừ `available_quantity` bắt buộc qua RPC có `FOR UPDATE` (`create_booking`, `update_ticket_type`).

### 4.3. Quy tắc Thanh toán (PayOS)

* **Không bao giờ tin trình duyệt:** query `?status=PAID` khi PayOS đưa khách về chỉ để biết đơn nào cần kiểm tra. Server luôn hỏi lại PayOS (`paymentRequests.get`) hoặc dùng webhook đã kiểm chữ ký (`webhooks.verify`).
* **Chỉ `confirm_booking_payment` được chuyển đơn sang `paid`**, và chỉ service_role gọi được. Không có đường nào để user tự đánh dấu đã thanh toán (đã xoá `mock_pay_booking`).
* **Hai đường xác nhận chạy song song**, cùng đi qua `settlePayment` / `confirmPayment`:
  1. **Webhook** `POST /api/payos/webhook`: PayOS tự báo khi tiền về (đường chính).
  2. **Kiểm tra lại**: khi khách quay về `/my-tickets?booking=…`, bấm "Tôi đã chuyển khoản", hoặc admin bấm "Kiểm tra PayOS" (dự phòng).
* **Webhook URL** đăng ký một lần cho mỗi kênh PayOS: `npm run payos:webhook -- https://<domain>/api/payos/webhook` (không cần deploy lại). Hiện đã đăng ký cho production.
* **Link thanh toán** hết hạn sau 15 phút. Tạo link mới thì kiểm tra và huỷ link cũ trước. Huỷ đơn thì huỷ link PayOS trước để khách không trả tiền sau khi vé đã trả về kho.
* **Ghi log mọi bước** bằng `logPayment()` vào `payment_logs` (kèm `console` cho Vercel Logs). Ghi log lỗi không được làm hỏng luồng thanh toán. Request webhook sai chữ ký chỉ ghi console (tránh bị spam đầy bảng).
* **Sự cố cần xử lý tay:** `BOOKING_CANCELLED` (tiền về cho đơn đã huỷ) và `AMOUNT_MISMATCH` (trả thiếu) → hoàn tiền hoặc liên hệ khách. Admin xem ở `/admin/logs?problems=1`.

### 4.4. Quy tắc cho AI Chatbot

* **Kỹ thuật Tool Calling:** Định nghĩa sẵn các tools trong `src/lib/ai/tools.ts` để AI truy vấn dữ liệu thật từ Supabase:
  * `searchEvents(keyword, date, category)`: Tìm kiếm lịch sự kiện.
  * `getEventDetails(eventId)`: Lấy chi tiết sự kiện, giá vé và số lượng vé còn trống.
  * `getMyBookings()`: Kiểm tra vé đã đặt của user đang đăng nhập.
* **Không bịa đặt thông tin (Anti-Hallucination):** System prompt bắt buộc AI **chỉ** trả lời thông tin sự kiện dựa trên kết quả trả về từ Tools. Nếu không có dữ liệu, phải thông báo rõ là chưa có sự kiện phù hợp.
* **Giới hạn ngữ cảnh:** Chỉ hỗ trợ các câu hỏi liên quan đến sự kiện, lịch trình, đặt vé và hỗ trợ khách hàng. Từ chối lịch sự các câu hỏi ngoài lề.
* **Không thao tác thay người dùng:** AI không tự đặt vé hay thanh toán; hướng dẫn người dùng bấm link sự kiện.
* **Trả về kèm Link:** Khi gợi ý sự kiện, luôn kèm đường dẫn trực tiếp tới trang chi tiết (`/events/[slug]`).

### 4.5. Quy tắc Git (Git Conventions)

* **Branching:** `main` (production), `dev` (development), `feat/ten-tinh-nang`, `fix/ten-loi`. (Hiện repo đang deploy từ nhánh `master`.)
* **Commit Message (Conventional Commits):**
  * `feat: thêm tính năng tìm kiếm sự kiện`
  * `fix: sửa lỗi trừ sai số lượng vé`
  * `docs: cập nhật tài liệu database`
  * `chore: cấu hình lại tailwind`

## 5. Luồng nghiệp vụ chính

### Đặt vé & thanh toán
```
Chọn vé → createBooking (RPC create_booking: giữ vé, đơn pending)
        → startPayment (tạo link PayOS, lưu payment_order_code) → chuyển sang trang QR PayOS
        → khách chuyển khoản
        ├─ PayOS gọi webhook → verify chữ ký → confirmPayment → RPC confirm_booking_payment → paid + mã QR vé
        └─ PayOS đưa khách về /my-tickets?booking=… → syncPayment("return") → hỏi PayOS → confirmPayment
```

### Trang người dùng
* **Vé của tôi** (`/my-tickets`): đơn chờ thanh toán (Thanh toán, Tôi đã chuyển khoản, Huỷ đơn) và vé đã thanh toán (mã QR).
* **Lịch sử thanh toán** (`/payment-history`): tổng đã chi, các giao dịch thành công (thời điểm trả, mã giao dịch), đơn đã huỷ.

### Trang quản trị (`/admin`, chỉ role `admin`)
* **Tổng quan:** doanh thu thực (tổng đơn `paid`), vé đã bán, đơn chờ, cảnh báo sự cố, đơn và log mới nhất.
* **Sự kiện:** danh sách; thêm; sửa thông tin; thêm, sửa, xoá hạng vé; xoá sự kiện (nếu đã có đơn thì phải chuyển `cancelled`).
* **Đơn hàng:** mọi đơn, lọc trạng thái, tìm theo mã PayOS, nút "Kiểm tra PayOS" cho đơn chờ.
* **Log thanh toán:** toàn bộ `payment_logs`, lọc theo nguồn, sự cố hoặc mã đơn.
* Cấp quyền admin: `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '…');`

## 6. Nhật ký thay đổi (đã làm)

* **Khởi tạo:** đặt vé, AI chatbot, giao diện mobile, CRUD sự kiện cơ bản, RPC chống overselling.
* **Sửa lỗi Next 16:** `Date.now()` khi prerender (thêm `await io()` trong `createClient`); validate ID đổi `z.uuid()` → `z.guid()` (seed dùng ID không chuẩn RFC).
* **Tích hợp PayOS:** thay mock payment bằng link thanh toán QR, webhook có chữ ký, kiểm tra lại khi khách quay về, huỷ link khi huỷ đơn, hết hạn link sau 15 phút, script đăng ký webhook. Đã test thanh toán thật trên local và production, và đăng ký webhook cho production.
* **Trang quản trị mở rộng:** tab Tổng quan / Sự kiện / Đơn hàng / Log thanh toán; doanh thu thực; sửa hạng vé an toàn (`update_ticket_type`); admin kiểm tra thanh toán với PayOS.
* **Log thanh toán bền vững:** bảng `payment_logs` + `logPayment()` ở mọi bước (webhook, return, manual, admin, checkout, cancel).
* **Trang người dùng:** tách "Lịch sử thanh toán" khỏi "Vé của tôi"; Vé của tôi chỉ còn đơn chờ và vé đã thanh toán.
* **Giao diện sáng/tối:** menu Sáng / Tối / Theo hệ thống ở Navbar và trang admin, không nháy khi tải trang, đồng bộ giữa các tab, toast theo theme.

### Việc còn mở
* Tự huỷ đơn `pending` quá hạn để trả vé về kho (cần `pg_cron` hoặc job định kỳ).
* Trang đang mở chưa tự cập nhật khi webhook về (cần Supabase Realtime hoặc polling).
* Gửi email vé sau khi thanh toán.

## 7. Skills cho AI (Claude Code)

Skill là bộ hướng dẫn cho Claude Code, đặt trong `.claude/skills/<tên>/SKILL.md`. Skill **không tự chạy** như một chương trình: Claude gọi nó khi công việc khớp với phần mô tả, hoặc người dùng gọi tay bằng `/<tên-skill>`. Skill chỉ có tác dụng khi làm việc qua Claude Code trong project này.

| Skill | Dùng khi | Làm gì |
|---|---|---|
| `update-architecture-doc` | Sau khi xong tính năng mới hoặc đổi cấu trúc (route, page, action, migration, RPC, dependency, biến môi trường, tích hợp, quy tắc, luồng) | Xem `git diff`, cập nhật đúng mục trong file này, kiểm chứng tên file/hàm/bảng tồn tại thật, cập nhật ngày "Cập nhật lần cuối" và §6 |

### Quy tắc đi kèm
* `AGENTS.md` (mục *Project rules*, được nạp ở mọi phiên) yêu cầu chạy `update-architecture-doc` trước khi báo cáo xong việc. Bỏ qua với sửa lỗi nhỏ, đổi style hay đổi chữ.
* Skill **không** chạy khi sửa code thủ công hoặc bằng công cụ AI khác. Khi đó gọi tay `/update-architecture-doc`, hoặc tự cập nhật file này.
* Thêm skill mới: tạo `.claude/skills/<tên>/SKILL.md` (frontmatter `name`, `description`) rồi ghi vào bảng trên.
