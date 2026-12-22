/**
 * Accent-insensitive text normalisation for Vietnamese search:
 * "Hà Nội" / "ha noi" / "HÀ NỘI" → "ha noi"; "đêm nhạc" → "dem nhac".
 */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

/** True when every word of `keyword` appears (accent-insensitively) in any of the fields. */
export function matchesKeyword(fields: ReadonlyArray<string | null | undefined>, keyword: string): boolean {
  const words = normalizeText(keyword).split(" ").filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalizeText(fields.filter((f): f is string => Boolean(f)).join(" "))
  return words.every((w) => haystack.includes(w))
}
