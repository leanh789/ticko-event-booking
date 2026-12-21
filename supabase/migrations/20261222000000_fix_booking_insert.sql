-- =====================================================================
-- Fix: người dùng có thể tự chèn thẳng một dòng vào `bookings` /
-- `booking_items` qua Supabase Data API (PostgREST) với status = 'paid',
-- total_amount tuỳ ý và qr_code tự đặt — bỏ qua hoàn toàn RPC
-- `create_booking` (không trừ kho) và PayOS (không cần trả tiền).
--
-- Nguyên nhân: policy "insert own" chỉ kiểm tra user_id = auth.uid(),
-- không giới hạn các cột khác hay trạng thái khởi tạo.
--
-- Mọi đơn hàng hợp lệ phải đi qua RPC `create_booking` (security definer,
-- luôn tạo với status = 'pending', total_amount tính từ server) nên thu
-- hồi quyền insert trực tiếp của role `authenticated` không ảnh hưởng
-- chức năng đặt vé.
-- =====================================================================

drop policy if exists "bookings: insert own" on public.bookings;
drop policy if exists "booking_items: insert own" on public.booking_items;

revoke insert on public.bookings from authenticated;
revoke insert on public.booking_items from authenticated;
