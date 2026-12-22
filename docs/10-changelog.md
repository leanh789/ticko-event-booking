[← Mục lục](./README.md)

# Nhật ký thay đổi (đã làm)

* **Khởi tạo:** đặt vé, AI chatbot, giao diện mobile, CRUD sự kiện cơ bản, RPC chống overselling.
* **Sửa lỗi Next 16:** `Date.now()` khi prerender (thêm `await io()` trong `createClient`); validate ID đổi `z.uuid()` → `z.guid()` (seed dùng ID không chuẩn RFC).
* **Tích hợp PayOS:** thay mock payment bằng link thanh toán QR, webhook có chữ ký, kiểm tra lại khi khách quay về, huỷ link khi huỷ đơn, hết hạn link sau 15 phút, script đăng ký webhook. Đã test thanh toán thật trên local và production, và đăng ký webhook cho production.
* **Trang quản trị mở rộng:** tab Tổng quan / Sự kiện / Đơn hàng / Log thanh toán; doanh thu thực; sửa hạng vé an toàn (`update_ticket_type`); admin kiểm tra thanh toán với PayOS.
* **Log thanh toán bền vững:** bảng `payment_logs` + `logPayment()` ở mọi bước (webhook, return, manual, admin, checkout, cancel).
* **Trang người dùng:** tách "Lịch sử thanh toán" khỏi "Vé của tôi"; Vé của tôi chỉ còn đơn chờ và vé đã thanh toán.
* **Giao diện sáng/tối:** menu Sáng / Tối / Theo hệ thống ở Navbar và trang admin, không nháy khi tải trang, đồng bộ giữa các tab, toast theo theme.
* **Tách tài liệu kiến trúc:** file `quy_t_c_ki_n_tr_c_d_n_ai_context.md` được chia thành các file theo chủ đề trong `docs/` (mục lục `docs/README.md`).
* **Tự cập nhật đơn `pending`:** `/my-tickets` polling 5 giây (`PendingPoller`, `router.refresh()`) khi còn đơn chờ thanh toán, tạm dừng khi tab ẩn, tự dừng khi hết đơn chờ.
* **Vá lỗ hổng tự tạo đơn "đã thanh toán":** `20261222000000_fix_booking_insert.sql` thu hồi quyền `INSERT` trực tiếp trên `bookings`/`booking_items` của user — trước đó policy RLS chỉ kiểm tra `user_id` nên ai đăng nhập cũng chèn được một dòng với `status = 'paid'` và `qr_code` tự đặt, bỏ qua RPC `create_booking` và PayOS. Đặt vé giờ chỉ còn một đường: RPC `create_booking`.

* **Sửa các issue mở (#2–#8, #10, #11):** link PayOS không bị thay khi đang xử lý/thiếu tiền (#2); tìm kiếm không dấu (#3); phân trang và số liệu đủ dữ liệu (#4); model AI dự phòng + nút thử lại (#5); cron tự huỷ đơn quá hạn (#6); soát vé `/admin/checkin` (#7); email vé qua Resend (#8); Vitest + GitHub Actions CI (#10); robots/sitemap/404 thật (#11). Migration mới: `20261222000001_expiry_checkin_email.sql` (**cần chạy trên Supabase Cloud**).

## Việc còn mở
* Quét QR bằng camera ở trang soát vé (hiện chỉ nhập tay / máy quét).
* Test DB tự động cho các RPC (xem hướng dẫn kiểm thử đồng thời trong `02-database.md`).
