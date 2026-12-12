[← Mục lục](./README.md)

# Quy tắc Code & Next.js

* **Server Components làm mặc định:** Chỉ thêm `'use client'` khi component thực sự cần state, event listener hoặc browser API.
* **Mutations dùng Server Actions:** Thao tác tạo/sửa/xoá và đặt vé, thanh toán dùng Server Actions trong `src/actions/`. API Route chỉ dùng cho `/api/chat` (streaming) và `/api/payos/webhook` (bên thứ ba gọi vào).
* **Strict TypeScript:** Tuyệt đối không dùng `any`. Dùng type sinh từ Supabase CLI (`npm run db:types`). Khi thêm migration mà chưa sinh lại được, cập nhật `src/types/database.types.ts` bằng tay cho khớp.
* **Validation:** Mọi dữ liệu đầu vào từ Form, Server Actions, API, `searchParams` đều phải validate bằng `Zod`. ID dùng `z.guid()` (không dùng `z.uuid()` vì dữ liệu seed có ID không theo chuẩn RFC).
* **Cache Components (Next 16):**
  * Component đọc `cookies()`, `searchParams` hoặc dữ liệu Supabase phải nằm trong `<Suspense>`.
  * Đọc thời gian hoặc số ngẫu nhiên (`Date.now()`, `new Date()`) trong Server Component phải sau `await io()` (`next/cache`). `createClient()` phía server đã gọi `io()` sẵn.
  * Route mới cần `npx next typegen` (hoặc chạy `dev`) để có type `PageProps<"/route">`.
* **UI/UX:** Tailwind CSS + shadcn/ui, responsive mobile và desktop. Văn bản giao diện bằng tiếng Việt.
* **Sáng/tối (dark mode):**
  * Màu luôn dùng token (`bg-background`, `text-foreground`, `bg-muted`, `border`…). Token tối định nghĩa trong `.dark` ở `globals.css`.
  * Màu cố định (vd. `text-emerald-700`) phải kèm biến thể tối (`dark:text-emerald-400`).
  * Utility tự viết có màu cố định cần nhánh `:where(.dark) &` (xem `hero-panel`, `glass`).
  * Người dùng chọn **Sáng / Tối / Theo hệ thống** từ menu `ThemeToggle` bất cứ lúc nào. Sáng/Tối lưu ở `localStorage` (`theme`); "Theo hệ thống" xoá giá trị đã lưu để theo hệ điều hành. Không đọc theme bằng cookie ở server (sẽ làm mất static prerender).
  * Component cần biết theme dùng `useTheme()` từ `@/lib/theme`. Chỉ đổi icon thì dùng class `dark:` để tránh lệch hydration.
