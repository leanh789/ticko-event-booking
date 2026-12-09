"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { toast } from "sonner"

import { syncPayment } from "@/actions/booking"

/**
 * Runs once when PayOS sends the buyer back to /my-tickets?booking=…
 * The query string is NOT trusted: it only says which booking to re-check,
 * and the server asks PayOS for the real status.
 */
export function PaymentReturn() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const handled = useRef(false)

  const bookingId = params.get("booking")
  const cancelled = params.get("cancel") === "true"

  useEffect(() => {
    if (!bookingId || handled.current) return
    handled.current = true

    void (async () => {
      const res = await syncPayment(bookingId, "return")
      if (!res.ok) toast.error(res.error)
      else if (res.data.status === "paid") toast.success("Thanh toán thành công! Vé điện tử đã sẵn sàng.")
      else if (cancelled) toast.info("Bạn đã huỷ thanh toán. Đơn vẫn được giữ, bạn có thể thanh toán lại.")
      else toast.info("Đang chờ ngân hàng xác nhận. Bấm “Tôi đã chuyển khoản” sau ít phút để kiểm tra lại.")
      router.replace(pathname)
      router.refresh()
    })()
  }, [bookingId, cancelled, pathname, router])

  return null
}
