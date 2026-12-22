"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const TABS = [
  { href: "/admin", label: "Tổng quan", exact: true },
  { href: "/admin/events", label: "Sự kiện" },
  { href: "/admin/bookings", label: "Đơn hàng" },
  { href: "/admin/checkin", label: "Soát vé" },
  { href: "/admin/logs", label: "Log thanh toán" },
]

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto text-sm font-medium">
      {TABS.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 transition-colors",
              active ? "bg-foreground text-background" : "hover:bg-muted",
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
