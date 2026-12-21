[← Mục lục](./README.md)

# Thiết kế Database (Supabase Schema)

Migrations trong `supabase/migrations/` (chạy theo thứ tự tên file):
`20261205000000_init.sql` → `20261205000001_grants.sql` → `20261205000002_payos.sql` → `20261209000000_admin_payment_logs.sql` → `20261222000000_fix_booking_insert.sql`.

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
   * Không có quyền `INSERT` trực tiếp cho `authenticated` (xem [05-security.md](./05-security.md)) — chỉ tạo được qua RPC `create_booking`.

5. **`booking_items`** (chi tiết vé trong đơn)
   * `id` (uuid, PK), `booking_id` (FK → `bookings.id`), `ticket_type_id` (FK → `ticket_types.id`), `quantity`, `unit_price`

6. **`payment_logs`** (nhật ký thanh toán, xem tại `/admin/logs`)
   * `id` (bigint identity), `created_at`
   * `source`: `webhook` | `return` (khách quay lại trang) | `manual` (khách bấm kiểm tra) | `admin` | `checkout` (tạo link) | `cancel`
   * `booking_id`, `order_code`, `amount`, `reference`
   * `result`: `PAID` | `ALREADY_PAID` | `NOT_FOUND` | `BOOKING_CANCELLED` | `AMOUNT_MISMATCH` | `LINK_CREATED` | `CANCELLED` | `IGNORED` | `ERROR` | `PAYOS_<status>`
   * `message`
   * Chỉ server (service_role) được ghi; chỉ admin được đọc.

## RPC (PostgreSQL functions, `SECURITY DEFINER`)

| Hàm | Ai được gọi | Làm gì |
|---|---|---|
| `create_booking(p_event_id, p_items)` | authenticated | Tạo đơn `pending`, khoá dòng `ticket_types` (`FOR UPDATE`) rồi trừ `available_quantity` → chống overselling |
| `cancel_booking(p_booking_id)` | authenticated (chủ đơn) | Huỷ đơn `pending`, trả vé về kho |
| `confirm_booking_payment(p_order_code, p_amount, p_reference)` | **chỉ service_role** | Khoá đơn theo `payment_order_code`, kiểm tra trạng thái và số tiền, rồi chuyển `paid` + tạo `qr_code`. Idempotent |
| `update_ticket_type(p_id, p_name, p_price, p_total_quantity)` | admin (`is_admin()`) | Sửa hạng vé, dịch `available_quantity` theo cùng độ lệch, không cho tổng < số đã bán/giữ |
| `is_admin()` | anon, authenticated | Helper cho RLS |
