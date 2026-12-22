import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { publicEnv } from "@/lib/env"
import { eventSlugExists, eventSlugFromPath } from "@/lib/event-exists"
import type { Database } from "@/types/database.types"

const PROTECTED_PREFIXES = ["/my-tickets", "/payment-history", "/admin"]
const AUTH_PAGES = ["/login", "/register"]

/**
 * Refreshes the Supabase auth session on every request and guards
 * protected routes. Called from `src/proxy.ts`.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        )
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)
  const { pathname } = request.nextUrl

  if (!isSignedIn && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  if (isSignedIn && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    url.search = ""
    return NextResponse.redirect(url)
  }

  // Unknown event slug → real HTTP 404 (notFound() inside a streamed page would answer 200).
  const slug = eventSlugFromPath(pathname)
  if (slug && !isSignedIn && !(await eventSlugExists(slug))) {
    const notFound = NextResponse.rewrite(new URL("/__not-found", request.url), { status: 404 })
    response.cookies.getAll().forEach((c) => notFound.cookies.set(c))
    return notFound
  }

  return response
}
