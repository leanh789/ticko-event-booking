import "server-only"

import { createServerClient } from "@supabase/ssr"
import { io } from "next/cache"
import { cookies } from "next/headers"

import { publicEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Create a new client per request — never share one across requests.
 */
export async function createClient() {
  const cookieStore = await cookies()
  // Supabase auth reads Date.now() to check token expiry. With Partial Prefetching,
  // cookies() can resolve during runtime prerender, so mark the clock read as IO.
  await io()

  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          )
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // Safe to ignore because the proxy refreshes the session.
        }
      },
    },
  })
}
