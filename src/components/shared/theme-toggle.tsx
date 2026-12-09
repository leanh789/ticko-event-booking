"use client"

import { Check, Monitor, Moon, Sun } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { useTheme, type ThemeMode } from "@/lib/theme"
import { cn } from "@/lib/utils"

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Sáng", icon: Sun },
  { mode: "dark", label: "Tối", icon: Moon },
  { mode: "system", label: "Theo hệ thống", icon: Monitor },
]

/** Appearance setting: Light / Dark / Follow system. Can be changed any time. */
export function ThemeToggle({ className }: { className?: string }) {
  const { mode, setMode } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Giao diện sáng/tối"
        title="Giao diện sáng/tối"
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-foreground/20 transition-colors hover:bg-muted"
      >
        {/* CSS picks the icon from the `dark` class, so server HTML is already right. */}
        <Sun className="size-4 dark:hidden" />
        <Moon className="hidden size-4 dark:block" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Giao diện"
          className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border bg-popover p-1.5 text-sm text-popover-foreground shadow-lg"
        >
          <p className="px-2.5 pt-1 pb-1.5 text-[11px] tracking-wider text-muted-foreground uppercase">Giao diện</p>
          {OPTIONS.map(({ mode: m, label, icon: Icon }) => (
            <button
              key={m}
              type="button"
              role="menuitemradio"
              aria-checked={mode === m}
              onClick={() => {
                setMode(m)
                setOpen(false)
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-muted",
                mode === m && "font-semibold",
              )}
            >
              <Icon className="size-4" />
              <span className="flex-1">{label}</span>
              {mode === m && <Check className="size-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
