import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { z } from "zod"

import { EventForm } from "@/components/admin/event-form"
import { TicketTypeManager } from "@/components/admin/ticket-type-manager"
import { getEventById } from "@/lib/data/events"
import { toDateTimeLocal } from "@/lib/format"

export const metadata: Metadata = { title: "Chỉnh sửa sự kiện" }

export default function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
      <EditEvent params={params} />
    </Suspense>
  )
}

async function EditEvent({ params }: Pick<PageProps<"/admin/events/[id]">, "params">) {
  const { id } = await params
  if (!z.guid().safeParse(id).success) notFound()
  const event = await getEventById(id)
  if (!event) notFound()

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl tracking-tight">{event.title}</h1>
        {event.status === "published" && (
          <Link href={`/events/${event.slug}`} className="text-sm font-semibold underline underline-offset-4">
            Xem trang công khai ↗
          </Link>
        )}
      </div>

      <section className="rounded-[28px] border p-6">
        <h2 className="mb-5 text-lg font-semibold">Thông tin sự kiện</h2>
        <EventForm
          eventId={event.id}
          defaultValues={{
            title: event.title,
            slug: event.slug,
            description: event.description ?? "",
            location: event.location,
            startTime: toDateTimeLocal(event.start_time),
            endTime: toDateTimeLocal(event.end_time),
            bannerUrl: event.banner_url ?? "",
            category: event.category,
            status: event.status,
          }}
        />
      </section>

      <section className="rounded-[28px] border p-6">
        <h2 className="mb-5 text-lg font-semibold">Hạng vé</h2>
        <TicketTypeManager eventId={event.id} tickets={event.ticket_types} />
      </section>
    </div>
  )
}
