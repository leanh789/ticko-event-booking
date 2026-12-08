# 🎟️ Event Booking Platform + AI Chatbot Assistant (AI Context & Rules)

Tài liệu này định nghĩa kiến trúc hệ thống, cấu trúc cơ sở dữ liệu và các quy tắc lập trình bắt buộc cho dự án đặt vé sự kiện tích hợp trợ lý ảo AI.

## 1. Tổng quan công nghệ (Tech Stack)

* **Framework:** Next.js (App Router, TypeScript)
* **Styling & UI:** Tailwind CSS + Shadcn/UI
* **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Realtime) sử dụng `@supabase/ssr`
* **AI Chatbot:** Vercel AI SDK + Google Gemini API (hoặc OpenAI) sử dụng kỹ thuật **Tool Calling (Function Calling)** để truy vấn trực tiếp dữ liệu từ Supabase.
* **Thanh toán:** Stripe, PayOS hoặc VNPay/MoMo (hoặc mock payment cho MVP).
* **Validation:** Zod + React Hook Form.

## 2. Thiết kế Database (Supabase Schema)

Các bảng cốt lõi trong Supabase:

1. **`profiles`** (Mở rộng từ `auth.users`)
   * `id` (uuid, PK, ref `auth.users`)
   * `full_name` (text), `avatar_url` (text), `role` (`user` | `admin`), `created_at` (timestamptz)

2. **`events`**
   * `id` (uuid, PK)
   * `title` (text), `slug` (text, unique), `description` (text)
   * `location` (text), `start_time` (timestamptz), `end_time` (timestamptz)
   * `banner_url` (text), `category` (text), `status` (`draft` | `published` | `cancelled`)

3. **`ticket_types`** (Các hạng vé cho từng sự kiện)
   * `id` (uuid, PK), `event_id` (uuid, FK -> `events.id`)
   * `name` (text - VD: VIP, Standard), `price` (numeric)
   * `total_quantity` (int), `available_quantity` (int)

4. **`bookings`** (Đơn đặt vé)
   * `id` (uuid, PK), `user_id` (uuid, FK -> `profiles.id`), `event_id` (uuid, FK -> `events.id`)
   * `total_amount` (numeric), `status` (`pending` | `paid` | `cancelled`)
   * `qr_code` (text), `created_at` (timestamptz)

5. **`booking_items`** (Chi tiết vé trong đơn)
   * `id` (uuid, PK), `booking_id` (uuid, FK -> `bookings.id`), `ticket_type_id` (uuid, FK -> `ticket_types.id`)
   * `quantity` (int), `unit_price` (numeric)

## 3. Cấu trúc thư mục (Folder Structure)

```text
src/
├── app/                  # Next.js App Router (pages, layouts, api routes)
│   ├── (auth)/           # Login, Register
│   ├── (main)/           # Trang chủ, Chi tiết sự kiện, Vé của tôi
│   ├── admin/            # Dashboard quản trị (CRUD sự kiện)
│   └── api/chat/         # Endpoint xử lý streaming cho AI Chatbot
├── components/
│   ├── ui/               # Shadcn/UI components
│   ├── shared/           # Navbar, Footer, EventCard
│   └── chatbot/          # ChatWidget, ChatMessage
├── lib/
│   ├── supabase/         # client.ts, server.ts, middleware.ts
│   └── ai/               # tools.ts, prompts.ts
├── actions/              # Next.js Server Actions (booking, events)
└── types/                # TypeScript interfaces & Supabase generated types
```

## 4. Bộ Quy tắc Dự án (Project Rules)

### 4.1. Quy tắc Code & Next.js

* **Server Components làm mặc định:** Chỉ thêm `'use client'` khi component thực sự cần state (`useState`, `useEffect`), event listener hoặc browser API.
* **Mutations dùng Server Actions:** Ưu tiên dùng Server Actions trong `src/actions/` cho các thao tác tạo/sửa/xóa sự kiện và đặt vé thay vì viết API Route thủ công (trừ API `/api/chat` cần streaming và webhook thanh toán).
* **Strict TypeScript:** Tuyệt đối không dùng `any`. Sử dụng type được sinh tự động từ Supabase CLI (`supabase gen types typescript`).
* **Validation:** Mọi dữ liệu đầu vào từ Form và Server Actions/API đều phải được validate bằng `Zod`.
* **UI/UX:** Sử dụng Tailwind CSS và Shadcn/UI, đảm bảo responsive trên cả mobile và desktop.

### 4.2. Quy tắc Bảo mật & Supabase

* **Bắt buộc bật RLS (Row Level Security):** Mọi bảng đều phải bật RLS.
  * `events` & `ticket_types`: Ai cũng có thể `SELECT` (với sự kiện `published`), chỉ `admin` mới được `INSERT/UPDATE/DELETE`.
  * `bookings` & `booking_items`: User chỉ được `SELECT` và `INSERT` đơn hàng của chính mình (`auth.uid() = user_id`).
* **Không lộ khóa bí mật:** Tuyệt đối không dùng `SUPABASE_SERVICE_ROLE_KEY` hoặc `AI_API_KEY` ở phía Client (không gắn tiền tố `NEXT_PUBLIC_`).
* **Chống Overselling:** Việc kiểm tra và trừ `available_quantity` khi đặt vé bắt buộc phải thực hiện thông qua **Database Transaction (PostgreSQL Function / RPC)** trong Supabase để tránh race condition.

### 4.3. Quy tắc cho AI Chatbot

* **Kỹ thuật Tool Calling:** Định nghĩa sẵn các tools trong `src/lib/ai/tools.ts` để AI truy vấn dữ liệu thật từ Supabase:
  * `searchEvents(keyword, date, category)`: Tìm kiếm lịch sự kiện.
  * `getEventDetails(eventId)`: Lấy chi tiết sự kiện, giá vé và số lượng vé còn trống.
  * `getMyBookings()`: Kiểm tra vé đã đặt của user đang đăng nhập.
* **Không bịa đặt thông tin (Anti-Hallucination):** System prompt bắt buộc AI **chỉ** trả lời thông tin sự kiện dựa trên kết quả trả về từ Tools. Nếu không có dữ liệu, phải thông báo rõ là chưa có sự kiện phù hợp.
* **Giới hạn ngữ cảnh:** Chỉ hỗ trợ các câu hỏi liên quan đến sự kiện, lịch trình, đặt vé và hỗ trợ khách hàng. Từ chối lịch sự các câu hỏi ngoài lề.
* **Trả về kèm Link:** Khi gợi ý sự kiện, luôn kèm đường dẫn trực tiếp tới trang chi tiết (`/events/[slug]`).

### 4.4. Quy tắc Git (Git Conventions)

* **Branching:** `main` (production), `dev` (development), `feat/ten-tinh-nang`, `fix/ten-loi`.
* **Commit Message (Conventional Commits):**
  * `feat: thêm tính năng tìm kiếm sự kiện`
  * `fix: sửa lỗi trừ sai số lượng vé`
  * `docs: cập nhật tài liệu database`
  * `chore: cấu hình lại tailwind`