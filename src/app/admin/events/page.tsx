import { Pencil } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { EventStatusBadge } from "@/components/admin/status-badges"
import { listAllEvents } from "@/lib/data/events"
import { formatDateTime } from "@/lib/format"

export const metadata: Metadata = { title: "Quản lý sự kiện" }

export default function AdminEventsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl tracking-tight">Sự kiện</h1>
          <p className="text-sm text-muted-foreground">
            Bấm vào sự kiện để sửa thông tin, hạng vé, hoặc xoá.
          </p>
        </div>
        <Link
          href="/admin/events/new"
          className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background"
        >
          + Thêm sự kiện
        </Link>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
        <EventTable />
      </Suspense>
    </div>
  )
}

async function EventTable() {
  const events = await listAllEvents()

  return (
    <div className="overflow-x-auto rounded-[28px] border">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left text-muted-foreground">
          <tr>
            <th className="px-5 py-3 font-medium">Sự kiện</th>
            <th className="px-5 py-3 font-medium">Thời gian</th>
            <th className="px-5 py-3 font-medium">Trạng thái</th>
            <th className="px-5 py-3 font-medium">Hạng vé</th>
            <th className="px-5 py-3 font-medium">Đã bán/giữ</th>
            <th className="px-5 py-3 font-medium">Còn</th>
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody>
          {events.map((e) => {
            const total = e.ticket_types.reduce((s, t) => s + t.total_quantity, 0)
            const left = e.ticket_types.reduce((s, t) => s + t.available_quantity, 0)
            return (
              <tr key={e.id} className="border-t hover:bg-muted/40">
                <td className="px-5 py-3">
                  <Link href={`/admin/events/${e.id}`} className="font-medium hover:underline">
                    {e.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{e.category} · /{e.slug}</p>
                </td>
                <td className="px-5 py-3 whitespace-nowrap">{formatDateTime(e.start_time)}</td>
                <td className="px-5 py-3"><EventStatusBadge status={e.status} /></td>
                <td className="px-5 py-3 tabular-nums">{e.ticket_types.length}</td>
                <td className="px-5 py-3 tabular-nums">{(total - left).toLocaleString("vi-VN")}</td>
                <td className="px-5 py-3 tabular-nums">{left.toLocaleString("vi-VN")}</td>
                <td className="px-5 py-3 text-right">
                  <Link
                    href={`/admin/events/${e.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium hover:bg-muted"
                  >
                    <Pencil className="size-3.5" /> Sửa
                  </Link>
                </td>
              </tr>
            )
          })}
          {events.length === 0 && (
            <tr>
              <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                Chưa có sự kiện. <Link href="/admin/events/new" className="underline">Tạo sự kiện đầu tiên</Link>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
