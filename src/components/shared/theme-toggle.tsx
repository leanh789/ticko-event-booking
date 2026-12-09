"use client"

import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const next = theme === "dark" ? "light" : "dark"
  const label = next === "dark" ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng"

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-foreground/20 transition-colors hover:bg-muted",
        className,
      )}
    >
      {/* Both icons are rendered; CSS picks one so the server HTML is already correct. */}
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </button>
  )
}
