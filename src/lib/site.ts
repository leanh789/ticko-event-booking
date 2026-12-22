/** Canonical public origin (no trailing slash), used by robots/sitemap/emails. */
export function getSiteUrl(): string {
  const configured = process.env.APP_URL
  if (configured && !configured.includes("localhost")) return configured.replace(/\/$/, "")
  return "https://ticko-event-booking.vercel.app"
}
