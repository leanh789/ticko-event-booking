"use client"

export default function MainError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <div className="hero-panel rounded-[32px] px-6 py-16 text-center md:px-12">
        <p className="font-display text-6xl tracking-tight">Ối!</p>
        <p className="mt-3 text-foreground/80">Không tải được dữ liệu. Vui lòng thử lại sau.</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background"
        >
          Thử lại
        </button>
      </div>
    </div>
  )
}
