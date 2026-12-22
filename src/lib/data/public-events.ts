import "server-only"

import { createClient } from "@supabase/supabase-js"

import { publicEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

/**
 * Published events for crawlers (sitemap). Uses a cookie-less anon client so
 * it works outside a user request; RLS still limits it to published events.
 * Returns [] on failure so the sitemap never breaks a build.
 */
export async function listPublishedEventSlugs(): Promise<{ slug: string; created_at: string }[]> {
  try {
    const supabase = createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await supabase
      .from("events")
      .select("slug, created_at")
      .eq("status", "published")
      .order("start_time", { ascending: true })
      .limit(5000)
    if (error) return []
    return data
  } catch {
    return []
  }
}
