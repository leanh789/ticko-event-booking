import { z } from "zod"

export const PAGE_SIZE = 20

export const pageSchema = z.coerce.number().int().min(1).max(10_000).catch(1)

/** Parses a `?page=` search param; anything invalid becomes page 1. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value
  return pageSchema.parse(raw ?? 1)
}

/** Inclusive `.range(from, to)` bounds for a 1-based page. */
export function pageRange(page: number, pageSize = PAGE_SIZE): { from: number; to: number } {
  const from = (page - 1) * pageSize
  return { from, to: from + pageSize - 1 }
}

export function totalPages(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** Builds `/path?a=b&page=n` keeping existing params (page 1 omits `page`). */
export function pageHref(
  path: string,
  params: Record<string, string | number | undefined>,
  page: number,
): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") qs.set(k, String(v))
  }
  if (page > 1) qs.set("page", String(page))
  const s = qs.toString()
  return s ? `${path}?${s}` : path
}
