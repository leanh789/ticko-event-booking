[← Mục lục](./README.md)

# Quy tắc Thanh toán (PayOS)

* **Không bao giờ tin trình duyệt:** query `?status=PAID` khi PayOS đưa khách về chỉ để biết đơn nào cần kiểm tra. Server luôn hỏi lại PayOS (`paymentRequests.get`) hoặc dùng webhook đã kiểm chữ ký (`webhooks.verify`).
* **Chỉ `confirm_booking_payment` được chuyển đơn sang `paid`**, và chỉ service_role gọi được. Không có đường nào để user tự đánh dấu đã thanh toán (đã xoá `mock_pay_booking`).
* **Hai đường xác nhận chạy song song**, cùng đi qua `settlePayment` / `confirmPayment`:
  1. **Webhook** `POST /api/payos/webhook`: PayOS tự báo khi tiền về (đường chính).
  2. **Kiểm tra lại**: khi khách quay về `/my-tickets?booking=…`, bấm "Tôi đã chuyển khoản", hoặc admin bấm "Kiểm tra PayOS" (dự phòng).
* **Webhook URL** đăng ký một lần cho mỗi kênh PayOS: `npm run payos:webhook -- https://<domain>/api/payos/webhook` (không cần deploy lại). Hiện đã đăng ký cho production.
* **Link thanh toán** hết hạn sau 15 phút. Tạo link mới thì kiểm tra và huỷ link cũ trước. Huỷ đơn thì huỷ link PayOS trước để khách không trả tiền sau khi vé đã trả về kho.
* **Ghi log mọi bước** bằng `logPayment()` vào `payment_logs` (kèm `console` cho Vercel Logs). Ghi log lỗi không được làm hỏng luồng thanh toán. Request webhook sai chữ ký chỉ ghi console (tránh bị spam đầy bảng).
* **Sự cố cần xử lý tay:** `BOOKING_CANCELLED` (tiền về cho đơn đã huỷ) và `AMOUNT_MISMATCH` (trả thiếu) → hoàn tiền hoặc liên hệ khách. Admin xem ở `/admin/logs?problems=1`.
