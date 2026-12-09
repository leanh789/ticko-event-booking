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

/** What the user picked: a fixed theme, or follow the operating system. */
export type ThemeMode = Theme | "system"

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function readMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === "light" || stored === "dark" ? stored : "system"
  } catch {
    return "system"
  }
}

function paint(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.style.colorScheme = theme
}

function subscribe(onChange: () => void) {
  // Another tab changed the setting: apply it here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY) return
    paint(readMode() === "system" ? systemTheme() : (readMode() as Theme))
    onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onStorage)
  }
}

/** Saves the choice and applies it. "system" clears the saved value so the OS setting wins. */
function setMode(mode: ThemeMode) {
  try {
    if (mode === "system") localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Private mode / storage disabled: the theme still applies to this page.
  }
  paint(mode === "system" ? systemTheme() : mode)
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/**
 * `theme`: what is shown now (light/dark). `mode`: the user's setting
 * (light/dark/system). Server + hydration render "light"/"system", then the
 * real values — no hydration mismatch.
 */
export function useTheme(): { theme: Theme; mode: ThemeMode; setMode: (m: ThemeMode) => void } {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "light")
  const mode = useSyncExternalStore<ThemeMode>(subscribe, readMode, () => "system")
  return { theme, mode, setMode }
}
