import { ArrowUpRight, Check, Play, Sparkles, Ticket } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"

import { OpenChatButton } from "@/components/chatbot/chat-widget"
import { searchEvents } from "@/lib/data/events"
import { formatPrice } from "@/lib/format"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=80"

export function Hero() {
  return (
    <section className="hero-panel relative mx-2 overflow-hidden rounded-[28px] sm:mx-3 sm:rounded-[32px] md:mx-6">
      <div className="mx-auto grid max-w-[1340px] gap-8 px-4 py-7 sm:gap-12 sm:px-6 sm:py-10 md:px-12 md:py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-6">
        <HeroCopy />
        <Suspense fallback={<HeroVisualSkeleton />}>
          <HeroVisual />
        </Suspense>
      </div>
    </section>
  )
}

function HeroCopy() {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-foreground text-background">
          <Ticket className="size-4" />
        </span>
        <div className="text-sm leading-tight">
          <p className="text-base font-semibold">Hàng trăm sự kiện</p>
          <p>
            Khám phá{" "}
            <Link href="/events" className="font-semibold underline underline-offset-2">
              Lịch sự kiện
            </Link>
          </p>
        </div>
      </div>

      <h1 className="mt-8 font-display text-[clamp(6.5rem,15vw,11rem)] leading-[0.85] font-normal tracking-[-0.04em]">
        Live<sup className="ml-1 align-super text-[0.38em] font-light">+</sup>
      </h1>

      <p className="mt-8 max-w-md text-lg leading-relaxed text-foreground/85 md:text-xl">
        Khám phá concert, hội thảo và giải chạy — Đặt vé trong 30 giây cùng trợ lý AI.
      </p>

      <div className="mt-8 flex items-center gap-4 border-b border-foreground/15 pb-6 text-sm">
        <span className="relative grid size-9 place-items-center rounded-full bg-background shadow-sm">
          <Sparkles className="size-4 text-brand" />
        </span>
        <p className="leading-tight text-foreground/80">
          Hỏi đáp tức thì về lịch & giá vé
          <br />
          Thanh toán an toàn
        </p>
        <span className="hidden text-foreground/40 sm:inline">/</span>
        <span className="hidden font-semibold sm:inline">AI 24/7</span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-6">
        <Link
          href="/events"
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-foreground px-6 sm:w-auto text-sm font-semibold text-background transition-transform hover:scale-[1.02]"
        >
          Đặt vé <span className="ml-1 font-normal opacity-80">— Ngay hôm nay</span>
        </Link>
        <OpenChatButton className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">
          Hỏi trợ lý AI <ArrowUpRight className="size-4" />
        </OpenChatButton>
      </div>
    </div>
  )
}

async function HeroVisual() {
  const [featured] = await searchEvents({}, 1)
  const tickets = featured?.ticket_types ?? []
  const total = tickets.reduce((s, t) => s + t.total_quantity, 0)
  const available = tickets.reduce((s, t) => s + t.available_quantity, 0)
  const soldPct = total > 0 ? Math.round(((total - available) / total) * 100) : null
  const cheapest = [...tickets].sort((a, b) => a.price - b.price)[0]
  const image = featured?.banner_url ?? FALLBACK_IMAGE
  const href = featured ? `/events/${featured.slug}` : "/events"

  return (
    <div className="relative mx-auto flex w-full max-w-[560px] flex-col gap-3 sm:block sm:h-[480px]">
      {/* Main orange card */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-brand sm:absolute sm:top-0 sm:left-1/2 sm:aspect-auto sm:h-[440px] sm:w-[260px] sm:-translate-x-[55%] sm:rounded-[30px]">
        <Image
          src={image}
          alt={featured?.title ?? "Sự kiện nổi bật"}
          fill
          priority
          sizes="(min-width: 640px) 260px, 100vw"
          className="object-cover mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand/50 via-transparent to-transparent" />
      </div>

      {/* Question chips */}
      <div className="absolute top-[14%] left-[2%] hidden flex-col items-start gap-3 sm:flex">
        <span className="ml-10 inline-flex items-center gap-2 rounded-full bg-background px-3 py-2 text-sm shadow-lg">
          <span className="grid size-5 place-items-center rounded-md bg-brand text-brand-foreground">
            <Check className="size-3.5" />
          </span>
          Line-up có hấp dẫn?
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-2 text-sm shadow-lg">
          <span className="grid size-5 place-items-center rounded-md bg-sky text-white">
            <Check className="size-3.5" />
          </span>
          Bạn đã chọn hạng vé?
        </span>
      </div>

      {/* Play button */}
      <Link
        href={href}
        aria-label="Xem sự kiện nổi bật"
        className="absolute top-[42%] left-1/2 hidden size-14 sm:grid -translate-x-[90%] place-items-center rounded-full bg-background shadow-xl transition-transform hover:scale-105"
      >
        <Play className="ml-0.5 size-5 fill-current" />
      </Link>

      {/* Stat glass card */}
      {soldPct !== null && (
        <div className="glass absolute top-[4%] right-0 hidden w-[170px] rounded-3xl p-4 shadow-lg sm:block">
          <p className="text-[11px] tracking-wider text-foreground/70 uppercase">— Đã bán</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight">{soldPct}%</p>
          <p className="mt-1 text-sm leading-snug text-foreground/75">vé của sự kiện nổi bật</p>
        </div>
      )}

      {/* Ticket glass card */}
      {featured && (
        <Link
          href={href}
          className="glass flex w-full items-center gap-4 rounded-3xl p-3 shadow-xl transition-transform hover:-translate-y-0.5 sm:absolute sm:right-0 sm:bottom-0 sm:w-[300px]"
        >
          <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-muted">
            <Image src={image} alt="" fill sizes="96px" className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 text-lg leading-tight">{featured.title}</p>
            {cheapest && (
              <p className="mt-1 text-2xl font-bold tracking-tight">{formatPrice(cheapest.price)}</p>
            )}
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-background px-2 py-0.5 text-xs font-semibold">
              <Ticket className="size-3" /> {featured.category}
            </span>
          </div>
        </Link>
      )}
    </div>
  )
}

function HeroVisualSkeleton() {
  return <div className="mx-auto h-[380px] w-full max-w-[560px] animate-pulse sm:h-[480px] rounded-[30px] bg-white/30" />
}
