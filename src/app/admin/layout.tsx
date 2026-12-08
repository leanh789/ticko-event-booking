import Link from "next/link"
import { Suspense } from "react"

import { LogoMark } from "@/components/shared/logo"
import { requireAdmin } from "@/lib/auth"

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-6 md:px-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="flex items-center gap-2 font-semibold">
          <LogoMark /> Ticko Admin
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/admin/events/new" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-background">
            + Sự kiện mới
          </Link>
          <Link href="/" className="hover:underline">Về trang chủ</Link>
        </nav>
      </header>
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
