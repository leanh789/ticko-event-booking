import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"

import { CategoryStrip } from "@/components/events/category-strip"
import { Hero } from "@/components/events/hero"
import { EventCard, EventGridSkeleton } from "@/components/shared/event-card"
import { searchEvents } from "@/lib/data/events"

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryStrip />

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 md:px-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">— Sắp diễn ra</p>
            <h2 className="font-display text-4xl tracking-tight md:text-6xl">Sự kiện nổi bật</h2>
          </div>
          <Link href="/events" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold underline underline-offset-4">
            Xem tất cả <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <Suspense fallback={<EventGridSkeleton />}>
          <UpcomingEvents />
        </Suspense>
      </section>
    </>
  )
}

async function UpcomingEvents() {
  const events = await searchEvents({}, 6)
  if (events.length === 0) {
    return <p className="rounded-3xl bg-muted/60 p-10 text-center text-muted-foreground">Chưa có sự kiện nào.</p>
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <EventCard key={e.id} event={e} />
      ))}
    </div>
  )
}
