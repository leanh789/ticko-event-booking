[← Mục lục](./README.md)

# Luồng nghiệp vụ chính

## Đặt vé & thanh toán
```
Chọn vé → createBooking (RPC create_booking: giữ vé, đơn pending)
        → startPayment (tạo link PayOS, lưu payment_order_code) → chuyển sang trang QR PayOS
        → khách chuyển khoản
        ├─ PayOS gọi webhook → verify chữ ký → confirmPayment → RPC confirm_booking_payment → paid + mã QR vé
        └─ PayOS đưa khách về /my-tickets?booking=… → syncPayment("return") → hỏi PayOS → confirmPayment
```

## Trang người dùng
* **Vé của tôi** (`/my-tickets`): đơn chờ thanh toán (Thanh toán, Tôi đã chuyển khoản, Huỷ đơn) và vé đã thanh toán (mã QR). Khi còn đơn chờ, trang tự refresh mỗi 5 giây để đổi sang "đã thanh toán" khi webhook về.
* **Lịch sử thanh toán** (`/payment-history`): tổng đã chi, các giao dịch thành công (thời điểm trả, mã giao dịch), đơn đã huỷ.

## Trang quản trị (`/admin`, chỉ role `admin`)
* **Phân trang:** Đơn hàng, Log thanh toán (20/trang) và `/events` (12/trang) dùng `?page=`; số liệu Tổng quan và "Đã thu" cộng trên **toàn bộ** đơn `paid` (đọc từng lô 1000 dòng).
* **Tổng quan:** doanh thu thực (tổng đơn `paid`), vé đã bán, đơn chờ, cảnh báo sự cố, đơn và log mới nhất.
* **Sự kiện:** danh sách; thêm; sửa thông tin; thêm, sửa, xoá hạng vé; xoá sự kiện (nếu đã có đơn thì phải chuyển `cancelled`).
* **Đơn hàng:** mọi đơn, lọc trạng thái, tìm theo mã PayOS, nút "Kiểm tra PayOS" cho đơn chờ.
* **Soát vé** (`/admin/checkin`): nhập hoặc dùng máy quét (gõ mã + Enter) để soát mã QR; hiện trạng thái OK / đã dùng / chưa thanh toán / không tìm thấy kèm thông tin đơn. Chưa hỗ trợ quét bằng camera.
* **Log thanh toán:** toàn bộ `payment_logs`, lọc theo nguồn, sự cố hoặc mã đơn.
* Cấp quyền admin: `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '…');`

## SEO
* `/robots.txt` và `/sitemap.xml` (sự kiện `published`). Slug sự kiện không tồn tại trả HTTP **404 thật** (proxy kiểm tra trước, vì trang stream sẽ trả 200 kể cả khi gọi `notFound()`).
