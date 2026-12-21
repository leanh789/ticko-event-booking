import { CalendarDays, MapPin } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import QRCode from "qrcode"
import { Suspense } from "react"

import { AccountTabs } from "@/components/events/account-tabs"
import { BookingActions } from "@/components/events/booking-actions"
import { PendingPoller } from "@/components/events/pending-poller"
import { PaymentReturn } from "@/components/events/payment-return"
import { requireUser } from "@/lib/auth"
import { getMyBookings } from "@/lib/data/events"
import { formatDateTime, formatPrice } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { BookingStatus, BookingWithDetails } from "@/types"

export const metadata: Metadata = { title: "Vé của tôi" }

const STATUS: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: "Chờ thanh toán", className: "bg-brand/15 text-brand" },
  paid: { label: "Đã thanh toán", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  cancelled: { label: "Đã huỷ", className: "bg-muted text-muted-foreground" },
}

export default function MyTicketsPage() {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-16 md:px-10">
      <div className="hero-panel mb-8 rounded-[28px] px-5 py-7 sm:rounded-[32px] sm:px-6 sm:py-10 md:px-12">
        <p className="text-sm text-foreground/70">— Tài khoản</p>
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">Vé của tôi</h1>
      </div>
      <AccountTabs active="tickets" />
      <Suspense fallback={null}>
        <PaymentReturn />
      </Suspense>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[28px] bg-muted" />}>
        <BookingList />
      </Suspense>
    </div>
  )
}

async function BookingList() {
  await requireUser("/my-tickets")
  const bookings = await getMyBookings()

  if (bookings.length === 0) {
    return (
      <div className="rounded-[28px] bg-muted/60 p-10 text-center">
        <p className="text-muted-foreground">Bạn chưa đặt vé nào.</p>
        <Link href="/events" className="mt-4 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background">
          Khám phá sự kiện
        </Link>
      </div>
    )
  }

  // Cancelled orders live in /payment-history so this page only shows
  // what still matters: orders to pay and tickets to use.
  const pending = bookings.filter((b) => b.status === "pending")
  const paid = bookings.filter((b) => b.status === "paid")
  const cancelledCount = bookings.length - pending.length - paid.length

  return (
    <div className="space-y-10">
      {pending.length > 0 && <PendingPoller />}
      {pending.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">
            Chờ thanh toán <span className="text-muted-foreground">({pending.length})</span>
          </h2>
          <ul className="space-y-4">
            {pending.map((b) => (
              <li key={b.id} id={b.id}>
                <BookingCard booking={b} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          Vé đã thanh toán <span className="text-muted-foreground">({paid.length})</span>
        </h2>
        {paid.length > 0 ? (
          <ul className="space-y-4">
            {paid.map((b) => (
              <li key={b.id} id={b.id}>
                <BookingCard booking={b} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[28px] bg-muted/60 p-8 text-center text-sm text-muted-foreground">
            Chưa có vé nào đã thanh toán.
          </p>
        )}
      </section>

      {cancelledCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {cancelledCount} đơn đã huỷ —{" "}
          <Link href="/payment-history?tab=cancelled" className="underline underline-offset-4">
            xem trong Lịch sử thanh toán
          </Link>
        </p>
      )}
    </div>
  )
}

async function BookingCard({ booking }: { booking: BookingWithDetails }) {
  const status = STATUS[booking.status]
  const qr =
    booking.status === "paid" && booking.qr_code
      ? await QRCode.toDataURL(booking.qr_code, { margin: 1, width: 240 })
      : null

  return (
    <article className="grid gap-4 rounded-[28px] bg-muted/60 p-3 md:grid-cols-[180px_1fr_auto]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-brand md:aspect-auto">
        {booking.events?.banner_url && (
          <Image src={booking.events.banner_url} alt="" fill sizes="180px" className="object-cover" />
        )}
      </div>

      <div className="flex flex-col gap-2 p-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", status.className)}>
            {status.label}
          </span>
          <span className="text-xs text-muted-foreground">#{booking.id.slice(0, 8).toUpperCase()}</span>
        </div>
        {booking.events ? (
          <Link href={`/events/${booking.events.slug}`} className="font-display text-3xl leading-tight hover:underline">
            {booking.events.title}
          </Link>
        ) : (
          <p className="font-display text-3xl">Sự kiện không còn tồn tại</p>
        )}
        {booking.events && (
          <div className="space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <CalendarDays className="size-4" /> {formatDateTime(booking.events.start_time)}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4" /> {booking.events.location}
            </p>
          </div>
        )}
        <ul className="text-sm">
          {booking.booking_items.map((i) => (
            <li key={i.id}>
              {i.quantity} × {i.ticket_types?.name ?? "Vé"} — {formatPrice(i.unit_price)}
            </li>
          ))}
        </ul>
        <p className="text-lg font-bold">{formatPrice(booking.total_amount)}</p>
        {booking.status === "pending" && (
          <BookingActions bookingId={booking.id} hasPaymentLink={Boolean(booking.payment_order_code)} />
        )}
      </div>

      {qr && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[22px] bg-background p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR code */}
          <img src={qr} alt="Mã QR vé" width={140} height={140} />
          <p className="font-mono text-[10px] text-muted-foreground">{booking.qr_code}</p>
        </div>
      )}
    </article>
  )
}
