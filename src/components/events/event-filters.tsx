import { Search } from "lucide-react"

import { EVENT_CATEGORIES } from "@/lib/validations/event"

/** Plain GET form → works without JS and keeps filters in the URL. */
export function EventFilters({
  keyword,
  category,
  date,
}: {
  keyword?: string
  category?: string
  date?: string
}) {
  const field =
    "h-11 rounded-full border border-foreground/10 bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"

  return (
    <form action="/events" className="flex flex-col gap-2 rounded-[28px] bg-muted/60 p-2 md:flex-row">
      <label className="relative flex-1">
        <span className="sr-only">Từ khoá</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          name="keyword"
          defaultValue={keyword}
          placeholder="Tìm sự kiện, nghệ sĩ, địa điểm…"
          maxLength={100}
          className={`${field} w-full pl-10`}
        />
      </label>
      <label>
        <span className="sr-only">Danh mục</span>
        <select name="category" defaultValue={category ?? ""} className={`${field} w-full md:w-44`}>
          <option value="">Tất cả danh mục</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Ngày</span>
        <input type="date" name="date" defaultValue={date} className={`${field} w-full md:w-44`} />
      </label>
      <button
        type="submit"
        className="h-11 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
      >
        Tìm kiếm
      </button>
    </form>
  )
}
