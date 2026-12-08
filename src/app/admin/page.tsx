import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { listAllEvents } from "@/lib/data/events"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { EventStatus } from "@/types"

export const metadata: Metadata = { title: "Quản trị" }

const STATUS: Record<EventStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  published: "bg-emerald-500/15 text-emerald-700",
  cancelled: "bg-destructive/10 text-destructive",
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
      <Dashboard />
    </Suspense>
  )
}

async function Dashboard() {
  const events = await listAllEvents()
  const tickets = events.flatMap((e) => e.ticket_types)
  const sold = tickets.reduce((s, t) => s + (t.total_quantity - t.available_quantity), 0)
  const revenue = tickets.reduce((s, t) => s + (t.total_quantity - t.available_quantity) * t.price, 0)

  const stats = [
    { label: "Sự kiện", value: events.length.toLocaleString("vi-VN") },
    { label: "Đang mở bán", value: events.filter((e) => e.status === "published").length.toLocaleString("vi-VN") },
    { label: "Vé đã giữ/bán", value: sold.toLocaleString("vi-VN") },
    { label: "Doanh thu ước tính", value: `${(revenue / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}tr ₫` },
  ]

  return (
    <div className="space-y-8">
      <div className="hero-panel grid gap-3 rounded-[32px] p-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="glass rounded-3xl p-5">
            <p className="text-[11px] tracking-wider text-foreground/70 uppercase">— {s.label}</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-[28px] border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-medium">Sự kiện</th>
              <th className="px-5 py-3 font-medium">Thời gian</th>
              <th className="px-5 py-3 font-medium">Trạng thái</th>
              <th className="px-5 py-3 font-medium">Vé còn</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t hover:bg-muted/40">
                <td className="px-5 py-3">
                  <Link href={`/admin/events/${e.id}`} className="font-medium hover:underline">
                    {e.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{e.category}</p>
                </td>
                <td className="px-5 py-3 whitespace-nowrap">{formatDateTime(e.start_time)}</td>
                <td className="px-5 py-3">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS[e.status])}>
                    {e.status}
                  </span>
                </td>
                <td className="px-5 py-3 tabular-nums">
                  {e.ticket_types.reduce((s, t) => s + t.available_quantity, 0)}
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">
                  Chưa có sự kiện.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
