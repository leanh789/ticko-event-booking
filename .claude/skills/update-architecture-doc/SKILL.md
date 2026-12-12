---
name: update-architecture-doc
description: Cập nhật bộ tài liệu kiến trúc trong thư mục docs/ (mỗi file một chủ đề) cho khớp với những gì project vừa thay đổi. Dùng NGAY SAU KHI hoàn thành một tính năng mới, thêm/xoá/đổi tên route, page, server action, component chính, thư mục; thêm migration (bảng, cột, RPC, RLS, grant); thêm/đổi dependency, biến môi trường, tích hợp bên thứ ba (PayOS, AI…); hoặc đổi quy tắc bảo mật/luồng nghiệp vụ. Cũng dùng khi người dùng yêu cầu "cập nhật tài liệu kiến trúc" hay "cập nhật docs". Không dùng cho sửa lỗi nhỏ không đổi cấu trúc, đổi style/CSS, hay đổi nội dung văn bản.
---

# Cập nhật tài liệu kiến trúc (`docs/`)

Tài liệu nằm trong `docs/` ở gốc project, **mỗi file một chủ đề**, mục lục ở `docs/README.md`. Đây là nguồn sự thật về kiến trúc cho người và AI, nên phải khớp với code **sau** thay đổi. Mục tiêu: mỗi thay đổi của project được ghi vào **đúng file theo nội dung**, không dồn hết vào một file.

## Khi nào chạy

Chạy ở **cuối** công việc, sau khi code đã xong và typecheck/build qua, trước khi báo cáo cho người dùng.

## Mỗi file trong `docs/` chứa gì

| File | Chứa | Không chứa |
|---|---|---|
| `README.md` | Giới thiệu ngắn, ngày "Cập nhật lần cuối", link production, bảng Mục lục, "Đọc gì trước khi sửa code" | Chi tiết kỹ thuật |
| `01-tech-stack.md` | Bảng công nghệ (tên + phiên bản chính + ghi chú), bảng biến môi trường (tên, Public/Server-only, dùng cho) | Giá trị biến môi trường |
| `02-database.md` | Danh sách file migration theo thứ tự, từng bảng + cột, bảng RPC (ai được gọi, làm gì) | Policy RLS chi tiết (để ở `05`) |
| `03-folder-structure.md` | Cây thư mục `src/`, `scripts/`, `supabase/`, `docs/` kèm chú thích 1 dòng | Từng component UI nhỏ |
| `04-code-rules.md` | Quy tắc code: Server/Client Component, Server Actions, TypeScript, Zod, Cache Components Next 16, UI, dark mode | Quy tắc bảo mật, thanh toán |
| `05-security.md` | RLS từng bảng, khoá bí mật, khi nào dùng service role, chống overselling | |
| `06-payment-payos.md` | Quy tắc PayOS: xác nhận thanh toán, webhook, link hết hạn, log, xử lý sự cố | Sơ đồ luồng (để ở `09`) |
| `07-ai-chatbot.md` | Danh sách tool AI, chống bịa thông tin, giới hạn ngữ cảnh | |
| `08-git.md` | Nhánh, quy ước commit | |
| `09-flows.md` | Luồng đặt vé & thanh toán, chức năng các trang người dùng, trang admin | Quy tắc (chỉ mô tả luồng) |
| `10-changelog.md` | Nhật ký tính năng đã làm (mỗi tính năng 1 dòng), "Việc còn mở" | Thay đổi về skill |
| `11-ai-skills.md` | Bảng skill trong `.claude/skills/` và quy tắc đi kèm | |

## Các bước

1. **Xác định phạm vi thay đổi.** Chạy `git status --short` và `git diff --stat` (hoặc `git diff --stat HEAD~N` nếu đã commit), đọc diff của các file quan trọng. Liệt kê từng thay đổi có ý nghĩa với tài liệu.

2. **Tra file code đã đổi → file doc cần sửa.** Một thay đổi thường chạm **nhiều** file doc, phải sửa đủ tất cả:

   | File code đã đổi | File doc cần xem |
   |---|---|
   | `package.json` (dependency mới / lên phiên bản lớn) | `01-tech-stack.md` |
   | `.env.example`, `process.env.X` mới | `01-tech-stack.md` (bảng biến môi trường) |
   | `supabase/migrations/*.sql`: bảng, cột, enum | `02-database.md` (thêm file migration vào danh sách + bảng/cột) |
   | `supabase/migrations/*.sql`: function / RPC, grant | `02-database.md` (bảng RPC) |
   | `supabase/migrations/*.sql`: policy RLS | `05-security.md` |
   | `src/app/**` page/route mới, `src/actions/*`, `src/lib/*` mới, thư mục mới | `03-folder-structure.md`, và `09-flows.md` nếu người dùng/admin thấy được |
   | `src/app/api/**` | `03-folder-structure.md`, và `04-code-rules.md` nếu thêm loại API Route mới |
   | `src/lib/payos.ts`, `src/lib/payment-log.ts`, `api/payos/**`, `actions/booking.ts` | `06-payment-payos.md`, `09-flows.md` |
   | `src/lib/ai/**`, `api/chat/**` | `07-ai-chatbot.md` |
   | `src/lib/supabase/admin.ts`, `proxy.ts`, `lib/supabase/middleware.ts`, `lib/auth.ts` | `05-security.md` |
   | `next.config.*`, `globals.css`, theme, quy ước component | `04-code-rules.md` |
   | `.claude/skills/**` | `11-ai-skills.md` (không ghi vào changelog) |
   | Mọi tính năng hoàn thành | `10-changelog.md`: thêm 1 dòng; nếu nó làm xong một mục "Việc còn mở" thì xoá mục đó, việc mới phát sinh thì thêm vào |

   Ví dụ: thêm tính năng "gửi email vé" có migration bảng `email_logs`, action mới, env `RESEND_API_KEY` → sửa `01` (dependency + env), `02` (bảng + migration), `05` (RLS của bảng), `03` (file mới), `09` (luồng sau thanh toán), `10` (changelog, xoá "Gửi email vé" khỏi Việc còn mở).

3. **Đọc file doc đó trước khi sửa**, rồi sửa đúng mục bên trong. Thông tin đã có thì **sửa tại chỗ**, không thêm bản trùng. Mỗi sự thật chỉ ghi ở **một** file (theo bảng "Mỗi file chứa gì"); file khác cần nhắc tới thì dẫn link, ví dụ `xem [06-payment-payos.md](./06-payment-payos.md)`.

4. **Chủ đề lớn mới không thuộc file nào** (vd. một tích hợp mới có nhiều quy tắc riêng): tạo file đánh số tiếp theo, vd. `12-email.md`, dòng đầu là `[← Mục lục](./README.md)`, tiêu đề `# …`; thêm vào bảng Mục lục trong `docs/README.md` và vào bảng "Mỗi file chứa gì" ở skill này.

5. **Kiểm chứng trước khi ghi.** Mọi tên file, route, hàm, bảng, cột, biến môi trường ghi vào tài liệu phải tồn tại thật. Dùng Glob/Grep để xác nhận, không ghi theo trí nhớ. Phiên bản lấy từ `package.json`. Thứ đã bị xoá khỏi code thì xoá khỏi tài liệu.

6. **Cập nhật dòng "Cập nhật lần cuối"** trong `docs/README.md` thành ngày hôm nay (định dạng DD/MM/YYYY).

7. **Báo lại cho người dùng** một dòng: những file nào trong `docs/` đã được cập nhật và cập nhật gì.

## Quy ước viết

- Viết **tiếng Việt**, ngắn gọn, giữ đúng cấu trúc hiện có. Không đổi tên file hay tiêu đề, không gộp lại thành một file lớn.
- Mỗi file bắt đầu bằng `[← Mục lục](./README.md)`, tiêu đề cấp 1 `#`, các mục con `##`.
- **Không xoá** quy tắc cũ trừ khi code đã thật sự bỏ nó. Khi một quy tắc thay đổi, sửa tại chỗ.
- Cây thư mục chỉ ghi file/thư mục có ý nghĩa kiến trúc, không liệt kê từng component UI nhỏ.
- **Không bao giờ** ghi giá trị bí mật (key, token, mật khẩu, email người dùng) vào tài liệu. Chỉ ghi tên biến.
- Changelog: mỗi tính năng 1 dòng, bắt đầu bằng tên in đậm, ví dụ `* **Gửi email vé:** …`.
