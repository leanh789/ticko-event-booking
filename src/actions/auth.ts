"use server"

import { redirect } from "next/navigation"

import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import { loginSchema, registerSchema } from "@/lib/validations/auth"
import type { ActionResult } from "@/types"

function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/"
}

export async function login(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { ok: false, error: "Email hoặc mật khẩu không đúng" }

  redirect(safeNext(next))
}

export async function register(input: unknown): Promise<ActionResult<{ needsConfirmation: boolean }>> {
  const parsed = registerSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  })
  if (error) return { ok: false, error: error.message }

  // Email confirmation enabled → no session yet.
  if (!data.session) return { ok: true, data: { needsConfirmation: true } }

  redirect("/")
}

export async function logout(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/")
}
