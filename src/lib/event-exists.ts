const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Extracts the slug from `/events/<slug>` (nothing deeper), or null. */
export function eventSlugFromPath(pathname: string): string | null {
  const m = /^\/events\/([^/]+)\/?$/.exec(pathname)
  if (!m) return null
  const slug = decodeURIComponent(m[1])
  return slug.length <= 160 && SLUG_RE.test(slug) ? slug : null
}

/**
 * Fast existence check against PostgREST, used by the proxy so an unknown
 * event URL gets a real HTTP 404 (streamed pages can't change status after the
 * shell is sent). Returns `true` (= don't block) on any error or missing config:
 * the page itself still calls notFound().
 * Uses the service-role key when available so drafts are not reported missing
 * to admins; the page applies RLS for what is actually shown.
 */
export async function eventSlugExists(
  slug: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return true
  try {
    const res = await fetchImpl(
      `${url}/rest/v1/events?select=id&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      },
    )
    if (!res.ok) return true
    const rows: unknown = await res.json()
    return !Array.isArray(rows) || rows.length > 0
  } catch {
    return true
  }
}
