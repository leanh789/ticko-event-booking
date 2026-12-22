[← Mục lục](./README.md)

# Quy tắc Bảo mật & Supabase

* **Bắt buộc bật RLS** trên mọi bảng:
  * `events` & `ticket_types`: ai cũng `SELECT` được sự kiện `published`; chỉ `admin` được `INSERT/UPDATE/DELETE`.
  * `bookings` & `booking_items`: user chỉ `SELECT` đơn của mình; admin đọc được tất cả. **Không có `INSERT` trực tiếp** — mọi đơn phải tạo qua RPC `create_booking`. Đổi trạng thái đơn chỉ qua RPC.
  * `payment_logs`: chỉ admin đọc; chỉ service_role ghi.
* **Không tạo đơn bằng INSERT thẳng:** `20261222000000_fix_booking_insert.sql` thu hồi quyền `insert` trên `bookings`/`booking_items` của role `authenticated` và xoá policy "insert own". Trước migration này, user có thể tự chèn một dòng `bookings` với `status = 'paid'`, `qr_code` tự đặt — bỏ qua `create_booking` (không trừ kho) và PayOS (không cần trả tiền), vì policy cũ chỉ kiểm tra `user_id = auth.uid()` mà không giới hạn các cột khác. Giờ đặt vé chỉ còn một đường: RPC `create_booking` (SECURITY DEFINER, luôn tạo `status = 'pending'`, tự tính `total_amount`).
* **Không lộ khoá bí mật:** `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `PAYOS_*` chỉ dùng phía server, không bao giờ gắn tiền tố `NEXT_PUBLIC_`, không commit `.env.local`. File dùng service role phải `import "server-only"`.
* **Service role chỉ dùng khi bắt buộc:** chỉ trong `src/lib/supabase/admin.ts`, cho luồng thanh toán (webhook không có session) và ghi log. Trang admin đọc dữ liệu bằng client thường + RLS `is_admin()`.
* **Chống Overselling:** kiểm tra và trừ `available_quantity` bắt buộc qua RPC có `FOR UPDATE` (`create_booking`, `update_ticket_type`).
* **Cron:** `/api/cron/expire-bookings` chỉ chạy khi header `Authorization: Bearer ${CRON_SECRET}` khớp (so sánh `timingSafeEqual`); `CRON_SECRET` chưa đặt → luôn 401. `expire_booking` chỉ service_role gọi được.
* **Soát vé:** `check_in_booking` cho `authenticated` gọi nhưng tự kiểm `is_admin()` (không phải admin → `FORBIDDEN`); `anon` bị thu hồi quyền. `bookings` không có quyền `UPDATE` cho user nên không tự đặt `checked_in_at`.
* **Proxy kiểm slug:** `src/lib/event-exists.ts` gọi PostgREST bằng **publishable key** (RLS áp dụng, không dùng service role trong proxy) để biết slug có tồn tại. Bỏ qua kiểm tra khi người dùng đã đăng nhập (admin xem nháp) và khi lỗi/thiếu khoá; trang vẫn tự `notFound()`. Slug nháp với khách ẩn danh trả 404 giống slug không tồn tại.
* **Email vé:** gửi qua Resend REST, khoá `RESEND_API_KEY` chỉ server; địa chỉ người nhận lấy bằng `auth.admin.getUserById` (service role), nội dung email được escape HTML.
