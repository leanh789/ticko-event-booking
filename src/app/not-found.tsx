import Link from "next/link"

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-3">
      <div className="hero-panel w-full max-w-3xl rounded-[32px] px-6 py-20 text-center">
        <p className="font-display text-[8rem] leading-none tracking-[-0.04em]">
          404<sup className="text-4xl">+</sup>
        </p>
        <p className="mt-4 text-foreground/80">Không tìm thấy trang hoặc sự kiện bạn cần.</p>
        <Link
          href="/events"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background"
        >
          Xem lịch sự kiện
        </Link>
      </div>
    </div>
  )
}
