[← Mục lục](./README.md)

# Quy tắc cho AI Chatbot

* **Kỹ thuật Tool Calling:** Định nghĩa sẵn các tools trong `src/lib/ai/tools.ts` để AI truy vấn dữ liệu thật từ Supabase:
  * `searchEvents(keyword, date, category)`: Tìm kiếm lịch sự kiện.
  * `getEventDetails(eventId)`: Lấy chi tiết sự kiện, giá vé và số lượng vé còn trống.
  * `getMyBookings()`: Kiểm tra vé đã đặt của user đang đăng nhập.
* **Không bịa đặt thông tin (Anti-Hallucination):** System prompt bắt buộc AI **chỉ** trả lời thông tin sự kiện dựa trên kết quả trả về từ Tools. Nếu không có dữ liệu, phải thông báo rõ là chưa có sự kiện phù hợp.
* **Giới hạn ngữ cảnh:** Chỉ hỗ trợ các câu hỏi liên quan đến sự kiện, lịch trình, đặt vé và hỗ trợ khách hàng. Từ chối lịch sự các câu hỏi ngoài lề.
* **Không thao tác thay người dùng:** AI không tự đặt vé hay thanh toán; hướng dẫn người dùng bấm link sự kiện.
* **Trả về kèm Link:** Khi gợi ý sự kiện, luôn kèm đường dẫn trực tiếp tới trang chi tiết (`/events/[slug]`).
