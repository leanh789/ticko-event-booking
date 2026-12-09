import Link from "next/link"

import { cn } from "@/lib/utils"

const TABS = [
  { key: "tickets", href: "/my-tickets", label: "Vé của tôi" },
  { key: "history", href: "/payment-history", label: "Lịch sử thanh toán" },
] as const

/** Switches between the two account pages: tickets to use vs. payment records. */
export function AccountTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav className="mb-8 flex gap-1 text-sm font-medium">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "rounded-full px-4 py-2 transition-colors",
            active === t.key ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
