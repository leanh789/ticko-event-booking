[← Mục lục](./README.md)

# Skills cho AI (Claude Code)

Skill là bộ hướng dẫn cho Claude Code, đặt trong `.claude/skills/<tên>/SKILL.md`. Skill **không tự chạy** như một chương trình: Claude gọi nó khi công việc khớp với phần mô tả, hoặc người dùng gọi tay bằng `/<tên-skill>`. Skill chỉ có tác dụng khi làm việc qua Claude Code trong project này.

| Skill | Dùng khi | Làm gì |
|---|---|---|
| `update-architecture-doc` | Sau khi xong tính năng mới hoặc đổi cấu trúc (route, page, action, migration, RPC, dependency, biến môi trường, tích hợp, quy tắc, luồng) | Xem `git diff`, cập nhật đúng file trong `docs/`, kiểm chứng tên file/hàm/bảng tồn tại thật, cập nhật ngày "Cập nhật lần cuối" ở `docs/README.md` và `10-changelog.md` |

## Quy tắc đi kèm
* `AGENTS.md` (mục *Project rules*, được nạp ở mọi phiên) yêu cầu chạy `update-architecture-doc` trước khi báo cáo xong việc. Bỏ qua với sửa lỗi nhỏ, đổi style hay đổi chữ.
* Skill **không** chạy khi sửa code thủ công hoặc bằng công cụ AI khác. Khi đó gọi tay `/update-architecture-doc`, hoặc tự cập nhật các file trong `docs/`.
* Thêm skill mới: tạo `.claude/skills/<tên>/SKILL.md` (frontmatter `name`, `description`) rồi ghi vào bảng trên.
