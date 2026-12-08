import "server-only"

import { createClient } from "@supabase/supabase-js"

import { publicEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

/**
 * Service-role Supabase client: bypasses RLS. Server-only, and only for
 * trusted flows that have no user session (PayOS webhook) or that must write
 * fields users may not touch (payment status). Never pass user input to it
 * without validating ownership first.
 */
export function createAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) throw new Error("Missing environment variable: SUPABASE_SERVICE_ROLE_KEY")

  return createClient<Database>(publicEnv.supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
