"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { cancelBooking, startPayment, syncPayment } from "@/actions/booking"

export function BookingActions({
  bookingId,
  hasPaymentLink,
}: {
  bookingId: string
  hasPaymentLink: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function pay() {
    startTransition(async () => {
      const res = await startPayment(bookingId)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      if (res.data.checkoutUrl) {
        window.location.href = res.data.checkoutUrl
        return
      }
      toast.success("Thanh toán thành công! Vé điện tử đã sẵn sàng.")
      router.refresh()
    })
  }

  function check() {
    startTransition(async () => {
      const res = await syncPayment(bookingId)
      if (!res.ok) toast.error(res.error)
      else if (res.data.status === "paid") toast.success("Thanh toán thành công! Vé điện tử đã sẵn sàng.")
      else toast.info("Chưa nhận được thanh toán cho đơn này.")
      router.refresh()
    })
  }

  function cancel() {
    if (!confirm("Huỷ đơn này và trả lại vé?")) return
    startTransition(async () => {
      const res = await cancelBooking(bookingId)
      if (!res.ok) toast.error(res.error)
      else toast.success("Đã huỷ đơn và hoàn vé.")
      router.refresh()
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={pay}
        className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-40"
      >
        {pending ? "Đang xử lý…" : "Thanh toán qua PayOS"}
      </button>
      {hasPaymentLink && (
        <button
          type="button"
          disabled={pending}
          onClick={check}
          className="inline-flex h-10 items-center rounded-full border px-5 text-sm font-medium disabled:opacity-40"
        >
          Tôi đã chuyển khoản
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={cancel}
        className="inline-flex h-10 items-center rounded-full border px-5 text-sm font-medium disabled:opacity-40"
      >
        Huỷ đơn
      </button>
    </div>
  )
}
