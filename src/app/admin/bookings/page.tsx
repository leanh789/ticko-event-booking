import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { z } from "zod"

import { CheckPaymentButton } from "@/components/admin/check-payment-button"
import { BookingStatusBadge } from "@/components/admin/status-badges"
import { Pagination } from "@/components/shared/pagination"
import { listBookingsAdmin } from "@/lib/data/admin"
import { formatDateTimeSeconds, formatPrice } from "@/lib/format"
import { PAGE_SIZE, pageHref, parsePage, totalPages } from "@/lib/pagination"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Đơn hàng" }

const filterSchema = z.object({
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  order: z.coerce.number().int().positive().optional(),
})

const TABS = [
  { value: undefined, label: "Tất cả" },
  { value: "pending", label: "Chờ thanh toán" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "cancelled", label: "Đã huỷ" },
] as const

function first(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v
  return s ? s : undefined
}

export default function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-5xl tracking-tight">Đơn hàng</h1>
        <p className="text-sm text-muted-foreground">
          Đơn đang chờ mà khách báo đã chuyển khoản: bấm “Kiểm tra PayOS” để đối soát và xác nhận.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
        <BookingTable searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function BookingTable({ searchParams }: Pick<PageProps<"/admin/bookings">, "searchParams">) {
  const sp = await searchParams
  const parsed = filterSchema.safeParse({ status: first(sp.status), order: first(sp.order) })
  const filters = parsed.success ? parsed.data : {}
  const page = parsePage(sp.page)
  const { rows: bookings, total: count, paidTotal: total } = await listBookingsAdmin({
    status: filters.status,
    orderCode: filters.order,
    page,
  })
  const pages = totalPages(count, PAGE_SIZE)
  if (page > pages) redirect(pageHref("/admin/bookings", { status: filters.status, order: filters.order }, pages))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 text-sm">
          {TABS.map((t) => (
            <Link
              key={t.label}
              href={t.value ? `/admin/bookings?status=${t.value}` : "/admin/bookings"}
              className={cn(
                "rounded-full px-3 py-1.5 font-medium",
                filters.status === t.value ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70",
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <form className="flex gap-2" action="/admin/bookings">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <input
            name="order"
            inputMode="numeric"
            defaultValue={filters.order ?? ""}
            placeholder="Tìm mã đơn PayOS"
            className="h-9 w-48 rounded-full border bg-background px-4 text-sm"
          />
          <button type="submit" className="h-9 rounded-full border px-4 text-sm font-medium hover:bg-muted">
            Tìm
          </button>
        </form>
      </div>

      <p className="text-sm text-muted-foreground">
        {count} đơn · Đã thu{" "}
        <span className="font-semibold text-foreground">{formatPrice(total)}</span>
      </p>

      <div className="overflow-x-auto rounded-[28px] border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Mã đơn</th>
              <th className="px-4 py-3 font-medium">Khách</th>
              <th className="px-4 py-3 font-medium">Sự kiện / Vé</th>
              <th className="px-4 py-3 font-medium">Số tiền</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              <th className="px-4 py-3 font-medium">Thời gian</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-t align-top hover:bg-muted/40">
                <td className="px-4 py-3 font-mono text-xs">
                  <p className="font-semibold">#{b.id.slice(0, 8).toUpperCase()}</p>
                  {b.payment_order_code && (
                    <Link
                      href={`/admin/logs?order=${b.payment_order_code}`}
                      className="text-muted-foreground hover:underline"
                      title="Xem log của mã đơn này"
                    >
                      PayOS {b.payment_order_code}
                    </Link>
                  )}
                </td>
                <td className="px-4 py-3">{b.profiles?.full_name ?? "Khách"}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{b.events?.title ?? "Sự kiện đã xoá"}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.booking_items.map((i) => `${i.quantity}× ${i.ticket_types?.name ?? "Vé"}`).join(", ")}
                  </p>
                </td>
                <td className="px-4 py-3 font-semibold tabular-nums whitespace-nowrap">{formatPrice(b.total_amount)}</td>
                <td className="px-4 py-3">
                  <BookingStatusBadge status={b.status} />
                  {b.payment_reference && (
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">GD {b.payment_reference}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                  <p>Đặt: {formatDateTimeSeconds(b.created_at)}</p>
                  {b.paid_at && <p className="text-emerald-700 dark:text-emerald-400">Trả: {formatDateTimeSeconds(b.paid_at)}</p>}
                </td>
                <td className="px-4 py-3 text-right">
                  {b.status === "pending" && b.payment_order_code && <CheckPaymentButton bookingId={b.id} />}
                </td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                  Không có đơn phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination path="/admin/bookings" params={{ status: filters.status, order: filters.order }} page={page} pages={pages} />
    </div>
  )
}
