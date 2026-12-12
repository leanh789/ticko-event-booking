# 🎟️ Ticko: Tài liệu kiến trúc & quy tắc (AI Context)

Bộ tài liệu này mô tả kiến trúc hệ thống, cơ sở dữ liệu và các quy tắc lập trình bắt buộc cho dự án đặt vé sự kiện **Ticko**, có tích hợp trợ lý ảo AI và thanh toán PayOS. Mỗi file chỉ nói về một chủ đề.

> Cập nhật lần cuối: 12/12/2026. Production: https://ticko-event-booking.vercel.app

## Mục lục

| File | Nội dung |
|---|---|
| [01-tech-stack.md](./01-tech-stack.md) | Công nghệ sử dụng, biến môi trường |
| [02-database.md](./02-database.md) | Bảng, cột, migration, RPC |
| [03-folder-structure.md](./03-folder-structure.md) | Cây thư mục `src/` |
| [04-code-rules.md](./04-code-rules.md) | Quy tắc code, Next.js 16, Cache Components, dark mode |
| [05-security.md](./05-security.md) | RLS, khoá bí mật, service role, chống overselling |
| [06-payment-payos.md](./06-payment-payos.md) | Quy tắc thanh toán PayOS, webhook, log, xử lý sự cố |
| [07-ai-chatbot.md](./07-ai-chatbot.md) | Tool Calling, chống bịa thông tin, giới hạn ngữ cảnh |
| [08-git.md](./08-git.md) | Nhánh, commit message |
| [09-flows.md](./09-flows.md) | Luồng đặt vé, trang người dùng, trang quản trị |
| [10-changelog.md](./10-changelog.md) | Nhật ký thay đổi, việc còn mở |
| [11-ai-skills.md](./11-ai-skills.md) | Skills cho Claude Code |

## Đọc gì trước khi sửa code

* Mọi thay đổi: [04-code-rules.md](./04-code-rules.md) và [05-security.md](./05-security.md).
* Đụng tới DB / migration: [02-database.md](./02-database.md).
* Đụng tới thanh toán: [06-payment-payos.md](./06-payment-payos.md).
* Đụng tới chatbot: [07-ai-chatbot.md](./07-ai-chatbot.md).
