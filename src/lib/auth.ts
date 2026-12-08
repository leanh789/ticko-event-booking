import "server-only"

import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Profile } from "@/types"

export type SessionUser = {
  id: string
  email: string | undefined
  profile: Profile | null
}

/** Returns the signed-in user (verified via getClaims) with their profile, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims?.sub) return null

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle()

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : undefined,
    profile,
  }
}

export async function requireUser(next = "/"): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return user
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin")
  if (user.profile?.role !== "admin") redirect("/")
  return user
}
