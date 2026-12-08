"use client"

import { Minus, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import { createBooking, startPayment } from "@/actions/booking"
import { formatPrice } from "@/lib/format"
import type { TicketType } from "@/types"

const MAX_PER_TYPE = 10

export function TicketSelector({
  eventId,
  slug,
  tickets,
  isSignedIn,
  disabled,
}: {
  eventId: string
  slug: string
  tickets: TicketType[]
  isSignedIn: boolean
  disabled?: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [qty, setQty] = useState<Record<string, number>>({})

  const total = useMemo(
    () => tickets.reduce((sum, t) => sum + t.price * (qty[t.id] ?? 0), 0),
    [tickets, qty],
  )
  const count = Object.values(qty).reduce((a, b) => a + b, 0)

  function change(t: TicketType, delta: number) {
    setQty((prev) => {
      const next = Math.max(0, Math.min((prev[t.id] ?? 0) + delta, t.available_quantity, MAX_PER_TYPE))
      return { ...prev, [t.id]: next }
    })
  }

  function onBook() {
    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(`/events/${slug}`)}`)
      return
    }
    const items = Object.entries(qty)
      .filter(([, q]) => q > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }))

    startTransition(async () => {
      const res = await createBooking({ eventId, items })
      if (!res.ok) {
        toast.error(res.error)
        router.refresh()
        return
      }
      // Tickets are held; go straight to PayOS checkout.
      const pay = await startPayment(res.data.bookingId)
      if (pay.ok && pay.data.checkoutUrl) {
        window.location.href = pay.data.checkoutUrl
        return
      }
      if (pay.ok) toast.success("Đặt vé thành công! Vé điện tử đã sẵn sàng.")
      else toast.error(`Đã giữ vé nhưng ${pay.error.toLowerCase()}. Thanh toán lại trong mục Vé của tôi.`)
      router.push("/my-tickets")
    })
  }

  if (tickets.length === 0) {
    return <p className="text-sm text-muted-foreground">Sự kiện chưa mở bán vé.</p>
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {tickets.map((t) => {
          const q = qty[t.id] ?? 0
          const soldOut = t.available_quantity === 0
          return (
            <li
              key={t.id}
              className="flex items-center justify-between gap-4 rounded-2xl bg-background px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold">{t.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatPrice(t.price)} ·{" "}
                  {soldOut ? (
                    <span className="font-medium text-destructive">Hết vé</span>
                  ) : (
                    `còn ${t.available_quantity.toLocaleString("vi-VN")}`
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Giảm ${t.name}`}
                  onClick={() => change(t, -1)}
                  disabled={q === 0 || disabled}
                  className="grid size-10 place-items-center sm:size-8 rounded-full border disabled:opacity-30"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-6 text-center tabular-nums">{q}</span>
                <button
                  type="button"
                  aria-label={`Tăng ${t.name}`}
                  onClick={() => change(t, 1)}
                  disabled={soldOut || disabled || q >= Math.min(t.available_quantity, MAX_PER_TYPE)}
                  className="grid size-10 place-items-center sm:size-8 rounded-full bg-foreground text-background disabled:opacity-30"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/10 pt-4">
        <div>
          <p className="text-sm text-muted-foreground">{count} vé</p>
          <p className="text-2xl font-bold tracking-tight">{formatPrice(total)}</p>
        </div>
        <button
          type="button"
          onClick={onBook}
          disabled={pending || disabled || (isSignedIn && count === 0)}
          className="inline-flex h-12 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-40"
        >
          {pending ? "Đang giữ vé…" : isSignedIn ? "Đặt vé" : "Đăng nhập để đặt"}
        </button>
      </div>
    </div>
  )
}
