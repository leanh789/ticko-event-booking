import { cn } from "@/lib/utils"
import type { BookingStatus, EventStatus } from "@/types"

const pill = "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"

const BOOKING: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: "Chờ thanh toán", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  paid: { label: "Đã thanh toán", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  cancelled: { label: "Đã huỷ", className: "bg-muted text-muted-foreground" },
}

const EVENT: Record<EventStatus, { label: string; className: string }> = {
  draft: { label: "Nháp", className: "bg-muted text-muted-foreground" },
  published: { label: "Đang mở bán", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  cancelled: { label: "Đã huỷ", className: "bg-destructive/10 text-destructive" },
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const s = BOOKING[status]
  return <span className={cn(pill, s.className)}>{s.label}</span>
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const s = EVENT[status]
  return <span className={cn(pill, s.className)}>{s.label}</span>
}

/** Plain-language meaning of every payment_logs.result value. */
export const LOG_RESULT_HINT: Record<string, string> = {
  PAID: "Xác nhận thanh toán, đã cấp vé",
  ALREADY_PAID: "Đơn đã được xác nhận trước đó (bình thường)",
  NOT_FOUND: "Có thanh toán nhưng không có đơn khớp mã — kiểm tra / hoàn tiền",
  SAMPLE: "Webhook mẫu của PayOS khi đăng ký URL (bình thường)",
  BLOCKED_UNDERPAID: "Không tạo link mới vì link cũ khách chuyển thiếu — cần xử lý",
  BLOCKED_PROCESSING: "Không tạo link mới vì link cũ đang xử lý",
  EXPIRED: "Tự huỷ đơn quá hạn, vé đã trả về kho",
  EXPIRE_SKIPPED: "Bỏ qua huỷ đơn quá hạn (đã thanh toán / đang xử lý)",
  BOOKING_CANCELLED: "Tiền về nhưng đơn đã huỷ — cần hoàn tiền",
  AMOUNT_MISMATCH: "Khách trả thiếu tiền — cần xử lý",
  LINK_CREATED: "Đã tạo link thanh toán",
  CANCELLED: "Khách huỷ đơn, vé đã trả về kho",
  IGNORED: "PayOS báo giao dịch không thành công",
  ERROR: "Lỗi khi xử lý — xem cột ghi chú",
  PAYOS_PENDING: "PayOS: chưa nhận được tiền",
  PAYOS_EXPIRED: "PayOS: link đã hết hạn",
  PAYOS_CANCELLED: "PayOS: link đã bị huỷ",
  PAYOS_UNDERPAID: "PayOS: khách chuyển thiếu",
  PAYOS_PROCESSING: "PayOS: đang xử lý",
  PAYOS_FAILED: "PayOS: giao dịch thất bại",
}

function resultTone(result: string): string {
  if (result === "PAID") return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
  if (["ERROR", "NOT_FOUND", "BOOKING_CANCELLED", "AMOUNT_MISMATCH", "PAYOS_UNDERPAID", "PAYOS_FAILED", "BLOCKED_UNDERPAID"].includes(result)) {
    return "bg-destructive/10 text-destructive"
  }
  if (["LINK_CREATED", "PAYOS_PENDING", "PAYOS_PROCESSING"].includes(result)) return "bg-sky-500/15 text-sky-700 dark:text-sky-400"
  return "bg-muted text-muted-foreground"
}

export function LogResultBadge({ result }: { result: string }) {
  return (
    <span className={cn(pill, "font-mono", resultTone(result))} title={LOG_RESULT_HINT[result]}>
      {result}
    </span>
  )
}

export const LOG_SOURCE_LABEL: Record<string, string> = {
  webhook: "Webhook PayOS",
  return: "Khách quay lại trang",
  manual: "Khách bấm kiểm tra",
  admin: "Admin kiểm tra",
  checkout: "Tạo thanh toán",
  cancel: "Huỷ đơn",
  cron: "Tự huỷ đơn quá hạn",
}
