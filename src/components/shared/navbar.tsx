import Link from "next/link"
import { Suspense } from "react"

import { logout } from "@/actions/auth"
import { buttonVariants } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth"
import { cn } from "@/lib/utils"

import { LogoMark } from "./logo"
import { ThemeToggle } from "./theme-toggle"

const NAV_LINKS = [
  { href: "/events", label: "Sự kiện" },
  { href: "/events?category=%C3%82m%20nh%E1%BA%A1c", label: "Âm nhạc" },
  { href: "/events?category=H%E1%BB%99i%20th%E1%BA%A3o", label: "Hội thảo" },
  { href: "/my-tickets", label: "Vé của tôi" },
  { href: "/payment-history", label: "Lịch sử thanh toán" },
]

const pillCta =
  "inline-flex h-10 items-center rounded-full border border-foreground px-4 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"

export function Navbar() {
  return (
    <header className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-4 pt-5 pb-4 md:px-10 md:pt-7">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 text-sm">
          <LogoMark />
          <span className="hidden text-foreground/80 sm:inline">/ support@ticko.vn</span>
          <span className="font-semibold sm:hidden">Ticko</span>
        </Link>

        <nav className="hidden items-center text-sm font-medium md:flex">
          {NAV_LINKS.map((link, i) => (
            <span key={link.href} className="flex items-center">
              {i > 0 && <span aria-hidden className="mx-4 size-[3px] rounded-full bg-foreground/60" />}
              <Link href={link.href} className="transition-opacity hover:opacity-60">
                {link.label}
              </Link>
            </span>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Suspense fallback={<div className="h-10 w-44 animate-pulse rounded-full bg-muted" />}>
            <NavAuth />
          </Suspense>
        </div>
      </div>

      <nav className="-mx-1 flex gap-1 overflow-x-auto text-sm md:hidden">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="shrink-0 rounded-full bg-muted px-3 py-1.5 font-medium"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}

async function NavAuth() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div className="flex items-center gap-4 text-sm font-medium">
        <Link href="/login" className="sm:border-l sm:border-foreground/20 sm:pl-5">
          Đăng nhập
        </Link>
        <Link href="/register" className={pillCta}>
          <span>
            Đăng ký <span className="hidden font-normal lg:inline">— Miễn phí</span>
          </span>
        </Link>
      </div>
    )
  }

  const name = user.profile?.full_name ?? user.email ?? "Tài khoản"

  return (
    <div className="flex items-center gap-3 text-sm font-medium">
      {user.profile?.role === "admin" && (
        <Link href="/admin" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "rounded-full")}>
          Quản trị
        </Link>
      )}
      <span className="hidden max-w-40 truncate border-l border-foreground/20 pl-4 lg:block">
        {name}
      </span>
      <form action={logout}>
        <button type="submit" className={pillCta}>
          Đăng xuất
        </button>
      </form>
    </div>
  )
}
