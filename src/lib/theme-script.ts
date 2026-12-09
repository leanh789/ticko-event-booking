// Shared by the server layout (inline <head> script) and the client hook in
// theme.ts. No "use client" here: the layout needs the plain string.

export type Theme = "light" | "dark"

export const THEME_STORAGE_KEY = "theme"
export const THEME_CHANGE_EVENT = "themechange"

/** Sets the `dark` class on <html> before first paint; follows the OS until the user picks. */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}",e=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");function a(){var t=localStorage.getItem(k);var d=t?t==="dark":m.matches;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}a();m.addEventListener("change",function(){if(!localStorage.getItem(k)){a();window.dispatchEvent(new Event("${THEME_CHANGE_EVENT}"))}})}catch(_){}})()`
