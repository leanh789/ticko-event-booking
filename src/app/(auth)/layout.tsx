import Link from "next/link"

import { LogoMark } from "@/components/shared/logo"

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh gap-3 p-3 lg:grid-cols-2">
      <div className="hero-panel relative hidden flex-col justify-between overflow-hidden rounded-[32px] p-10 lg:flex">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <LogoMark /> Ticko
        </Link>
        <div>
          <p className="font-display text-[9rem] leading-[0.85] tracking-[-0.04em]">
            Live<sup className="text-5xl">+</sup>
          </p>
          <p className="mt-6 max-w-sm text-lg text-foreground/80">
            Một tài khoản cho mọi concert, hội thảo và giải chạy.
          </p>
        </div>
        <div className="absolute -right-16 -bottom-16 size-72 rounded-[48px] bg-brand/90" />
      </div>
      <div className="flex items-center justify-center px-2 py-10">
        <div className="w-full max-w-sm space-y-6">{children}</div>
      </div>
    </div>
  )
}
