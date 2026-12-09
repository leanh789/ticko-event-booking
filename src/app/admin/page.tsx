import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { BookingStatusBadge, LOG_SOURCE_LABEL, LogResultBadge } from "@/components/admin/status-badges"
import { getAdminOverview } from "@/lib/data/admin"
import { formatDateTimeSeconds, formatPrice } from "@/lib/format"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Quản trị" }

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
      <Overview />
    </Suspense>
  )
}

async function Overview() {
  const o = await getAdminOverview()

  const stats = [
    { label: "Doanh thu (đã thanh toán)", value: formatPrice(o.revenue), href: "/admin/bookings?status=paid" },
    { label: "Vé đã bán", value: o.ticketsSold.toLocaleString("vi-VN"), href: "/admin/bookings?status=paid" },
    { label: "Đơn chờ thanh toán", value: o.pendingCount.toLocaleString("vi-VN"), href: "/admin/bookings?status=pending" },
    {
      label: "Sự kiện đang mở bán",
      value: `${o.publishedCount} / ${o.eventCount}`,
      href: "/admin/events",
    },
  ]

  return (
    <div className="space-y-8">
      <div className="hero-panel grid gap-3 rounded-[32px] p-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="glass rounded-3xl p-5 transition-opacity hover:opacity-80">
            <p className="text-[11px] tracking-wider text-foreground/70 uppercase">— {s.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{s.value}</p>
          </Link>
        ))}
      </div>

      {o.problemCount > 0 && (
        <Link
          href="/admin/logs?problems=1"
          className="block rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm"
        >
          <span className="font-semibold text-destructive">⚠ {o.problemCount} sự cố thanh toán</span>{" "}
          <span className="text-muted-foreground">
            (lỗi xử lý, tiền về cho đơn đã huỷ, hoặc trả thiếu). Bấm để xem chi tiết.
          </span>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[28px] border p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Đơn hàng mới nhất</h2>
            <Link href="/admin/bookings" className="text-sm underline underline-offset-4">Xem tất cả</Link>
          </div>
          <ul className="divide-y">
            {o.recentBookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.events?.title ?? "Sự kiện đã xoá"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {b.profiles?.full_name ?? "Khách"} · {formatDateTimeSeconds(b.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-semibold tabular-nums">{formatPrice(b.total_amount)}</span>
                  <BookingStatusBadge status={b.status} />
                </div>
              </li>
            ))}
            {o.recentBookings.length === 0 && <li className="py-6 text-center text-muted-foreground">Chưa có đơn.</li>}
          </ul>
        </section>

        <section className="rounded-[28px] border p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Log thanh toán gần đây</h2>
            <Link href="/admin/logs" className="text-sm underline underline-offset-4">Xem tất cả</Link>
          </div>
          <ul className="divide-y">
            {o.recentLogs.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{LOG_SOURCE_LABEL[l.source] ?? l.source}</p>
                  <p className={cn("truncate text-xs text-muted-foreground", "font-mono")}>
                    {formatDateTimeSeconds(l.created_at)}
                    {l.order_code ? ` · #${l.order_code}` : ""}
                  </p>
                </div>
                <LogResultBadge result={l.result} />
              </li>
            ))}
            {o.recentLogs.length === 0 && (
              <li className="py-6 text-center text-muted-foreground">Chưa có log thanh toán.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  )
}
