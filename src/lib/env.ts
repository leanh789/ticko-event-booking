/**
 * Public (browser-safe) environment variables.
 * Secrets such as SUPABASE_SERVICE_ROLE_KEY / AI_API_KEY must NEVER be
 * prefixed with NEXT_PUBLIC_ and must only be read in server code.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

export const publicEnv = {
  supabaseUrl: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
}
