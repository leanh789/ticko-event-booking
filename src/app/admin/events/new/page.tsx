import type { Metadata } from "next"

import { EventForm } from "@/components/admin/event-form"

export const metadata: Metadata = { title: "Sự kiện mới" }

export default function NewEventPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-5xl tracking-tight">Sự kiện mới</h1>
      <div className="rounded-[28px] border p-6">
        <EventForm />
      </div>
      <p className="text-sm text-muted-foreground">Sau khi tạo, bạn có thể thêm các hạng vé.</p>
    </div>
  )
}
