"use client"

import { RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { adminCheckPayment } from "@/actions/admin"
import { cn } from "@/lib/utils"

const PAYOS_TEXT: Record<string, string> = {
  PENDING: "PayOS chưa nhận được tiền",
  EXPIRED: "Link thanh toán đã hết hạn, khách chưa trả",
  CANCELLED: "Link thanh toán đã bị huỷ",
  UNDERPAID: "Khách chuyển thiếu tiền",
  PROCESSING: "PayOS đang xử lý",
  FAILED: "Giao dịch thất bại",
}

export function CheckPaymentButton({ bookingId }: { bookingId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function check() {
    startTransition(async () => {
      const res = await adminCheckPayment(bookingId)
      if (!res.ok) toast.error(res.error)
      else if (res.data.status === "paid") toast.success("Đơn đã được xác nhận thanh toán")
      else toast.info(res.data.payos ? (PAYOS_TEXT[res.data.payos] ?? res.data.payos) : "Đơn chưa có link thanh toán")
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={check}
      disabled={pending}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap hover:bg-muted disabled:opacity-50"
    >
      <RefreshCw className={cn("size-3.5", pending && "animate-spin")} />
      Kiểm tra PayOS
    </button>
  )
}
