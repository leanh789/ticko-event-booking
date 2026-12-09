"use client"

import { useSyncExternalStore } from "react"

import { THEME_CHANGE_EVENT as CHANGE_EVENT, THEME_STORAGE_KEY, type Theme } from "@/lib/theme-script"

/**
 * Light/dark theme without a provider.
 *
 * - The user's choice is stored in localStorage under THEME_STORAGE_KEY
 *   ("light" | "dark"). No stored value = follow the OS setting.
 * - THEME_INIT_SCRIPT (theme-script.ts) runs inline in <head> and sets the
 *   `dark` class on <html> before the first paint, so there is no flash.
 *   Pages stay statically prerendered because nothing reads cookies.
 * - Tailwind's `dark:` variant and the `.dark` tokens in globals.css key off
 *   that class.
 */

export type { Theme }

function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    // Another tab changed the theme: apply it here too.
    if (e.key === THEME_STORAGE_KEY && e.newValue) applyTheme(e.newValue as Theme, false)
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onStorage)
  }
}

function applyTheme(theme: Theme, persist = true) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.style.colorScheme = theme
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Private mode / storage disabled: theme still applies for this page.
    }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/**
 * Current theme + setter. Renders "light" on the server and during hydration,
 * then the real value — no hydration mismatch.
 */
export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void } {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "light")
  return { theme, setTheme: applyTheme }
}
