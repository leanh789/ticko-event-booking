import Link from "next/link"
import { Suspense } from "react"

import { AdminNav } from "@/components/admin/admin-nav"
import { LogoMark } from "@/components/shared/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { requireAdmin } from "@/lib/auth"

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-6 md:px-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="flex items-center gap-2 font-semibold">
          <LogoMark /> Ticko Admin
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/admin/events/new" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-background">
            + Sự kiện mới
          </Link>
          <Link href="/" className="hover:underline">Về trang chủ</Link>
          <ThemeToggle />
        </nav>
      </header>
      <div className="mb-8 border-b pb-3">
        <Suspense fallback={<div className="h-9" />}>
          <AdminNav />
        </Suspense>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-muted" />}>
        <AdminGuard>{children}</AdminGuard>
      </Suspense>
    </div>
  )
}

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return <>{children}</>
}
