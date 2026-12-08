import { ArrowUpRight, MapPin } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { formatDateShort, formatPrice, minPrice } from "@/lib/format"
import type { EventWithTickets } from "@/types"

export function EventCard({ event }: { event: EventWithTickets }) {
  const from = minPrice(event.ticket_types)
  const available = event.ticket_types.reduce((sum, t) => sum + t.available_quantity, 0)
  const soldOut = event.ticket_types.length > 0 && available === 0

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-[28px] bg-muted/60 p-2 transition-colors hover:bg-muted"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-brand">
        {event.banner_url && (
          <Image
            src={event.banner_url}
            alt={event.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span className="glass absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-medium">
          {event.category}
        </span>
        <span className="absolute top-3 right-3 rounded-2xl bg-background px-3 py-1.5 text-center text-xs leading-tight font-semibold shadow-sm">
          {formatDateShort(event.start_time)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-3 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl leading-tight">{event.title}</h3>
          <ArrowUpRight className="mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5" />
          <span className="truncate">{event.location}</span>
        </p>
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="font-semibold">
            {from === null ? "Sắp mở bán" : from === 0 ? "Miễn phí" : `Từ ${formatPrice(from)}`}
          </span>
          {soldOut ? (
            <span className="rounded-full bg-foreground px-2.5 py-0.5 text-xs text-background">Hết vé</span>
          ) : (
            event.ticket_types.length > 0 && (
              <span className="text-xs text-muted-foreground">Còn {available.toLocaleString("vi-VN")} vé</span>
            )
          )}
        </div>
      </div>
    </Link>
  )
}

export function EventGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-[28px] bg-muted/60 p-2">
          <div className="aspect-[4/3] animate-pulse rounded-[22px] bg-muted" />
          <div className="space-y-2 px-3 py-4">
            <div className="h-6 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}
