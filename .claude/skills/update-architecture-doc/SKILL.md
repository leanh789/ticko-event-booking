---
name: update-architecture-doc
description: Cập nhật file tài liệu kiến trúc quy_t_c_ki_n_tr_c_d_n_ai_context.md sau mỗi thay đổi cấu trúc hoặc tính năng. Dùng NGAY SAU KHI hoàn thành một tính năng mới, thêm/xoá/đổi tên route, page, server action, component chính, thư mục; thêm migration (bảng, cột, RPC, RLS, grant); thêm/đổi dependency, biến môi trường, tích hợp bên thứ ba (PayOS, AI…); hoặc đổi quy tắc bảo mật/luồng nghiệp vụ. Cũng dùng khi người dùng yêu cầu "cập nhật tài liệu kiến trúc". Không dùng cho sửa lỗi nhỏ không đổi cấu trúc, đổi style/CSS, hay đổi nội dung văn bản.
---

# Cập nhật tài liệu kiến trúc

File cần cập nhật: `quy_t_c_ki_n_tr_c_d_n_ai_context.md` ở thư mục gốc project. Đây là nguồn sự thật về kiến trúc cho người và AI. Nó phải khớp với code **sau** thay đổi.

## Khi nào chạy

Chạy ở **cuối** công việc, sau khi code đã xong và typecheck/build qua, trước khi báo cáo cho người dùng.

## Các bước

1. **Xác định phạm vi thay đổi.** Xem `git status --short` và `git diff --stat`, cùng các file mới. Liệt kê những gì ảnh hưởng tới tài liệu.

2. **Đọc file tài liệu hiện tại** rồi cập nhật đúng mục tương ứng:

   | Thay đổi | Mục cần sửa |
   |---|---|
   | Dependency mới / đổi phiên bản lớn, dịch vụ ngoài | §1 Tech Stack |
   | Biến môi trường mới | §1 bảng Biến môi trường (ghi rõ Public hay Server-only) |
   | Migration mới: bảng, cột, enum | §2 danh sách bảng + danh sách file migration |
   | RPC / function mới hoặc đổi quyền | §2 bảng RPC (ai được gọi, làm gì) |
   | Route, page, API, action, component, thư mục lib mới | §3 cây thư mục |
   | Quy tắc mới (bảo mật, RLS, thanh toán, Next.js) | §4 mục quy tắc tương ứng |
   | Luồng người dùng / admin mới | §5 Luồng nghiệp vụ |
   | Mọi tính năng hoàn thành | §6 Nhật ký thay đổi: thêm 1 gạch đầu dòng ngắn |
   | Skill mới / đổi skill trong `.claude/skills/` | §7 Skills cho AI (không ghi vào §6) |
   | Việc đã làm xong nằm trong "Việc còn mở" | Xoá khỏi "Việc còn mở"; việc mới phát sinh thì thêm vào |

3. **Kiểm chứng trước khi ghi.** Mọi tên file, route, hàm, bảng, cột, biến môi trường ghi vào tài liệu phải tồn tại thật. Dùng Glob/Grep để xác nhận, không ghi theo trí nhớ. Phiên bản lấy từ `package.json`.

4. **Cập nhật dòng "Cập nhật lần cuối"** ở đầu file thành ngày hôm nay (định dạng DD/MM/YYYY).

5. **Báo lại cho người dùng** một dòng: những mục nào của tài liệu đã được cập nhật.

## Quy ước viết

- Viết **tiếng Việt**, ngắn gọn, giữ đúng cấu trúc và đánh số mục hiện có. Không đổi tên mục.
- **Không xoá** quy tắc cũ trừ khi code đã thật sự bỏ nó. Khi một quy tắc thay đổi, sửa tại chỗ thay vì thêm bản trùng.
- Cây thư mục chỉ ghi file/thư mục có ý nghĩa kiến trúc, không liệt kê từng component UI nhỏ.
- **Không bao giờ** ghi giá trị bí mật (key, token, mật khẩu, email người dùng) vào tài liệu. Chỉ ghi tên biến.
- Nhật ký thay đổi: mỗi tính năng 1 dòng, bắt đầu bằng tên in đậm, ví dụ `* **Gửi email vé:** …`.
