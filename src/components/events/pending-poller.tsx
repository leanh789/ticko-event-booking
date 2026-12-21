"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

const INTERVAL_MS = 5000

/**
 * Mounted only while the page has `pending` orders. Re-renders the server
 * data every few seconds so the order flips to "paid" once the PayOS webhook
 * lands. Pauses while the tab is hidden and refreshes on return. It unmounts
 * by itself when no pending order is left, which stops the polling.
 */
export function PendingPoller() {
  const router = useRouter()

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh()
    }
    const id = setInterval(tick, INTERVAL_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [router])

  return null
}
