import Link from "next/link"

import { EVENT_CATEGORIES } from "@/lib/validations/event"

/** Wordmark-style strip under the hero (mirrors the partner-logo row of the template). */
export function CategoryStrip() {
  return (
    <section className="mx-auto w-full max-w-[1400px] px-4 py-7 sm:py-10 md:px-10">
      <ul className="flex flex-wrap items-center justify-around gap-x-6 gap-y-4 sm:gap-x-10 sm:gap-y-6">
        {EVENT_CATEGORIES.map((c, i) => (
          <li key={c}>
            <Link
              href={`/events?category=${encodeURIComponent(c)}`}
              className={
                i % 2 === 0
                  ? "text-lg font-black sm:text-2xl tracking-tight transition-opacity hover:opacity-60"
                  : "font-display text-xl italic sm:text-3xl transition-opacity hover:opacity-60"
              }
            >
              {c}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
