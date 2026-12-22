import { timingSafeEqual } from "node:crypto"

/** True only when CRON_SECRET is set and `Authorization: Bearer <secret>` matches it. */
export function isAuthorizedCron(authorization: string | null, secret: string | undefined): boolean {
  if (!secret || !authorization) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(authorization)
  return given.length === expected.length && timingSafeEqual(given, expected)
}
