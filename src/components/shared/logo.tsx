import Link from "next/link"

import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex h-5 w-7", className)}>
      <span className="absolute top-0 left-0 h-3 w-5 -rotate-[28deg] rounded-full bg-current" />
      <span className="absolute right-0 bottom-0 h-3 w-5 -rotate-[28deg] rounded-full bg-current" />
    </span>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <LogoMark />
      <span className="font-semibold tracking-tight">Ticko</span>
    </Link>
  )
}
