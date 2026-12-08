import { CalendarDays, MapPin } from "lucide-react"
import type { Metadata } from "next"
import { io } from "next/cache"
import Image from "next/image"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { TicketSelector } from "@/components/events/ticket-selector"
import { getCurrentUser } from "@/lib/auth"
import { getEventBySlug } from "@/lib/data/events"
import { formatDateTime } from "@/lib/format"

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  return { title: event?.title ?? "Sự kiện", description: event?.description ?? undefined }
}

export default function EventDetailPage({ params }: PageProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EventDetail params={params} />
    </Suspense>
  )
}

async function EventDetail({ params }: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params
  const [event, user] = await Promise.all([getEventBySlug(slug), getCurrentUser()])
  if (!event) notFound()

  const isCancelled = event.status === "cancelled"
  await io()
  const isPast = new Date(event.end_time) < new Date()

  return (
    <article className="mx-auto w-full max-w-[1400px] px-4 pb-16 md:px-10">
      <div className="grid gap-5 sm:hero-panel sm:gap-8 sm:rounded-[32px] sm:p-4 md:p-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[26px] bg-brand lg:aspect-auto lg:min-h-[520px]">
          {event.banner_url && (
            <Image
              src={event.banner_url}
              alt={event.title}
              fill
              priority
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover"
            />
          )}
          <span className="glass absolute top-4 left-4 rounded-full px-3 py-1 text-sm font-medium">
            {event.category}
          </span>
        </div>

        <div className="flex flex-col gap-6 sm:p-2 md:p-4">
          <div>
            <h1 className="font-display text-4xl leading-none sm:text-5xl tracking-tight md:text-6xl">{event.title}</h1>
            <div className="mt-5 space-y-2 text-sm text-foreground/80">
              <p className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0" />
                {formatDateTime(event.start_time)} — {formatDateTime(event.end_time)}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                {event.location}
              </p>
            </div>
          </div>

          {event.description && (
            <p className="leading-relaxed whitespace-pre-line text-foreground/85">{event.description}</p>
          )}

          <div className="mt-auto rounded-3xl bg-muted p-3 sm:glass sm:p-4">
            <p className="mb-3 text-[11px] tracking-wider text-foreground/70 uppercase">— Chọn vé</p>
            {isCancelled || isPast ? (
              <p className="text-sm font-medium">
                {isCancelled ? "Sự kiện đã bị huỷ." : "Sự kiện đã kết thúc."}
              </p>
            ) : (
              <TicketSelector
                eventId={event.id}
                slug={event.slug}
                tickets={event.ticket_types}
                isSignedIn={Boolean(user)}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 md:px-10">
      <div className="h-[560px] animate-pulse rounded-[32px] bg-muted" />
    </div>
  )
}
