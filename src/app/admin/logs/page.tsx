import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { z } from "zod"

import { LOG_RESULT_HINT, LOG_SOURCE_LABEL, LogResultBadge } from "@/components/admin/status-badges"
import { Pagination } from "@/components/shared/pagination"
import { listPaymentLogs } from "@/lib/data/admin"
import { formatDateTimeSeconds, formatPrice } from "@/lib/format"
import { PAGE_SIZE, pageHref, parsePage, totalPages } from "@/lib/pagination"
import { PAYMENT_LOG_SOURCES } from "@/lib/payment-log"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Log thanh toán" }

const filterSchema = z.object({
  source: z.enum(PAYMENT_LOG_SOURCES).optional(),
  problems: z.literal("1").optional(),
  order: z.coerce.number().int().positive().optional(),
})

function first(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v
  return s ? s : undefined
}

export default function AdminLogsPage({ searchParams }: PageProps<"/admin/logs">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-5xl tracking-tight">Log thanh toán</h1>
        <p className="text-sm text-muted-foreground">
          Mọi lần PayOS gọi webhook, khách quay lại trang, bấm kiểm tra, tạo link hay huỷ đơn đều được ghi lại ở đây.
          Rê chuột lên kết quả để xem giải thích.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
        <LogTable searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function LogTable({ searchParams }: Pick<PageProps<"/admin/logs">, "searchParams">) {
  const sp = await searchParams
  const parsed = filterSchema.safeParse({
    source: first(sp.source),
    problems: first(sp.problems),
    order: first(sp.order),
  })
  const filters = parsed.success ? parsed.data : {}
  const page = parsePage(sp.page)
  const { rows: logs, total } = await listPaymentLogs({
    source: filters.source,
    problemsOnly: filters.problems === "1",
    orderCode: filters.order,
    page,
  })
  const pages = totalPages(total, PAGE_SIZE)
  if (page > pages) redirect(pageHref("/admin/logs", { source: filters.source, problems: filters.problems, order: filters.order }, pages))

  const chip = (active: boolean) =>
    cn("rounded-full px-3 py-1.5 font-medium", active ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")
  const noFilter = !filters.source && !filters.problems && !filters.order

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 text-sm">
          <Link href="/admin/logs" className={chip(noFilter)}>Tất cả</Link>
          <Link href="/admin/logs?problems=1" className={chip(filters.problems === "1")}>⚠ Sự cố</Link>
          {PAYMENT_LOG_SOURCES.map((s) => (
            <Link key={s} href={`/admin/logs?source=${s}`} className={chip(filters.source === s)}>
              {LOG_SOURCE_LABEL[s]}
            </Link>
          ))}
        </div>
        <form className="flex gap-2" action="/admin/logs">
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

      <div className="overflow-x-auto rounded-[28px] border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Thời gian</th>
              <th className="px-4 py-3 font-medium">Nguồn</th>
              <th className="px-4 py-3 font-medium">Kết quả</th>
              <th className="px-4 py-3 font-medium">Mã đơn PayOS</th>
              <th className="px-4 py-3 font-medium">Số tiền</th>
              <th className="px-4 py-3 font-medium">Mã GD</th>
              <th className="px-4 py-3 font-medium">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t align-top hover:bg-muted/40">
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{formatDateTimeSeconds(l.created_at)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{LOG_SOURCE_LABEL[l.source] ?? l.source}</td>
                <td className="px-4 py-3">
                  <LogResultBadge result={l.result} />
                  {LOG_RESULT_HINT[l.result] && (
                    <p className="mt-1 text-xs text-muted-foreground">{LOG_RESULT_HINT[l.result]}</p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  {l.order_code ? (
                    <Link href={`/admin/bookings?order=${l.order_code}`} className="hover:underline" title="Xem đơn hàng">
                      {l.order_code}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                  {l.amount != null ? formatPrice(l.amount) : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{l.reference ?? "—"}</td>
                <td className="max-w-72 px-4 py-3 text-xs break-words text-muted-foreground">{l.message ?? ""}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                  Chưa có log phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        path="/admin/logs"
        params={{ source: filters.source, problems: filters.problems, order: filters.order }}
        page={page}
        pages={pages}
      />
    </div>
  )
}
