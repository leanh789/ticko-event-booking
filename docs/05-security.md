[← Mục lục](./README.md)

# Quy tắc Bảo mật & Supabase

* **Bắt buộc bật RLS** trên mọi bảng:
  * `events` & `ticket_types`: ai cũng `SELECT` được sự kiện `published`; chỉ `admin` được `INSERT/UPDATE/DELETE`.
  * `bookings` & `booking_items`: user chỉ `SELECT`/`INSERT` đơn của mình; admin đọc được tất cả. Đổi trạng thái đơn chỉ qua RPC.
  * `payment_logs`: chỉ admin đọc; chỉ service_role ghi.
* **Không lộ khoá bí mật:** `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `PAYOS_*` chỉ dùng phía server, không bao giờ gắn tiền tố `NEXT_PUBLIC_`, không commit `.env.local`. File dùng service role phải `import "server-only"`.
* **Service role chỉ dùng khi bắt buộc:** chỉ trong `src/lib/supabase/admin.ts`, cho luồng thanh toán (webhook không có session) và ghi log. Trang admin đọc dữ liệu bằng client thường + RLS `is_admin()`.
* **Chống Overselling:** kiểm tra và trừ `available_quantity` bắt buộc qua RPC có `FOR UPDATE` (`create_booking`, `update_ticket_type`).
