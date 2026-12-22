import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { EventFilters } from "@/components/events/event-filters"
import { EventCard, EventGridSkeleton } from "@/components/shared/event-card"
import { Pagination } from "@/components/shared/pagination"
import { EVENTS_PAGE_SIZE, searchEventsPage } from "@/lib/data/events"
import { pageHref, parsePage, totalPages } from "@/lib/pagination"
import { eventSearchSchema } from "@/lib/validations/event"

export const metadata: Metadata = { title: "Sự kiện" }

function first(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v
  return s ? s : undefined
}

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-16 md:px-10">
      <div className="hero-panel mb-8 rounded-[28px] px-5 py-7 sm:rounded-[32px] sm:px-6 sm:py-10 md:px-12">
        <p className="text-sm text-foreground/70">— Lịch sự kiện</p>
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">Khám phá<sup className="text-3xl">+</sup></h1>
      </div>
      <Suspense fallback={<EventGridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Results({ searchParams }: Pick<PageProps<"/events">, "searchParams">) {
  const sp = await searchParams
  const parsed = eventSearchSchema.safeParse({
    keyword: first(sp.keyword),
    category: first(sp.category),
    date: first(sp.date),
  })
  const filters = parsed.success ? parsed.data : {}
  const page = parsePage(sp.page)
  const { events, total } = await searchEventsPage(filters, page, EVENTS_PAGE_SIZE)
  const pages = totalPages(total, EVENTS_PAGE_SIZE)
  if (page > pages) redirect(pageHref("/events", filters, pages))

  return (
    <div className="space-y-8">
      <EventFilters {...filters} />
      {events.length === 0 ? (
        <p className="rounded-3xl bg-muted/60 p-10 text-center text-muted-foreground">
          Chưa có sự kiện phù hợp. Thử từ khoá hoặc danh mục khác nhé.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
      <Pagination path="/events" params={filters} page={page} pages={pages} />
    </div>
  )
}
