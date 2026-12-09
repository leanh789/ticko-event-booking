import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { z } from "zod"

import { AccountTabs } from "@/components/events/account-tabs"
import { requireUser } from "@/lib/auth"
import { getMyBookings } from "@/lib/data/events"
import { formatDateTime, formatPrice } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { BookingWithDetails } from "@/types"

export const metadata: Metadata = { title: "Lịch sử thanh toán" }

const tabSchema = z.enum(["paid", "cancelled"]).catch("paid")

export default function PaymentHistoryPage({ searchParams }: PageProps<"/payment-history">) {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-16 md:px-10">
      <div className="hero-panel mb-8 rounded-[28px] px-5 py-7 sm:rounded-[32px] sm:px-6 sm:py-10 md:px-12">
        <p className="text-sm text-foreground/70">— Tài khoản</p>
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">Lịch sử thanh toán</h1>
      </div>
      <AccountTabs active="history" />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[28px] bg-muted" />}>
        <History searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function History({ searchParams }: Pick<PageProps<"/payment-history">, "searchParams">) {
  await requireUser("/payment-history")
  const sp = await searchParams
  const tab = tabSchema.parse(Array.isArray(sp.tab) ? sp.tab[0] : sp.tab)
  const bookings = await getMyBookings()

  const paid = bookings
    .filter((b) => b.status === "paid")
    .sort((a, b) => (b.paid_at ?? b.created_at).localeCompare(a.paid_at ?? a.created_at))
  const cancelled = bookings.filter((b) => b.status === "cancelled")
  const totalSpent = paid.reduce((s, b) => s + Number(b.total_amount), 0)
  const ticketCount = paid.reduce((s, b) => s + b.booking_items.reduce((n, i) => n + i.quantity, 0), 0)
  const rows = tab === "paid" ? paid : cancelled

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Tổng đã chi", value: formatPrice(totalSpent) },
          { label: "Giao dịch thành công", value: paid.length.toLocaleString("vi-VN") },
          { label: "Vé đã mua", value: ticketCount.toLocaleString("vi-VN") },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl bg-muted/60 p-5">
            <p className="text-[11px] tracking-wider text-muted-foreground uppercase">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 text-sm">
        {(
          [
            ["paid", `Đã thanh toán (${paid.length})`],
            ["cancelled", `Đã huỷ (${cancelled.length})`],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={key === "paid" ? "/payment-history" : "/payment-history?tab=cancelled"}
            className={cn(
              "rounded-full px-3 py-1.5 font-medium",
              tab === key ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70",
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[28px] bg-muted/60 p-10 text-center text-sm text-muted-foreground">
          {tab === "paid" ? "Bạn chưa có giao dịch thanh toán nào." : "Không có đơn đã huỷ."}
        </p>
      ) : (
        <ul className="divide-y rounded-[28px] border">
          {rows.map((b) => (
            <li key={b.id}>
              <HistoryRow booking={b} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function HistoryRow({ booking: b }: { booking: BookingWithDetails }) {
  const isPaid = b.status === "paid"
  return (
    <div className="grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="min-w-0 space-y-1">
        {b.events ? (
          <Link href={`/events/${b.events.slug}`} className="font-semibold hover:underline">
            {b.events.title}
          </Link>
        ) : (
          <p className="font-semibold">Sự kiện không còn tồn tại</p>
        )}
        <p className="text-sm text-muted-foreground">
          {b.booking_items.map((i) => `${i.quantity}× ${i.ticket_types?.name ?? "Vé"}`).join(", ")}
        </p>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <div>
            <dt className="inline">{isPaid ? "Thanh toán lúc: " : "Đặt lúc: "}</dt>
            <dd className="inline">{formatDateTime(isPaid && b.paid_at ? b.paid_at : b.created_at)}</dd>
          </div>
          <div>
            <dt className="inline">Mã đơn: </dt>
            <dd className="inline font-mono">#{b.id.slice(0, 8).toUpperCase()}</dd>
          </div>
          {b.payment_reference && b.payment_reference !== "FREE" && (
            <div>
              <dt className="inline">Mã giao dịch: </dt>
              <dd className="inline font-mono">{b.payment_reference}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
        <p className={cn("text-lg font-bold tabular-nums", !isPaid && "text-muted-foreground line-through")}>
          {formatPrice(b.total_amount)}
        </p>
        {isPaid ? (
          <Link href={`/my-tickets#${b.id}`} className="text-sm font-medium underline underline-offset-4">
            Xem vé →
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">Đã huỷ</span>
        )}
      </div>
    </div>
  )
}
