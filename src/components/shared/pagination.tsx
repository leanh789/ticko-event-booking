import Link from "next/link"

import { pageHref } from "@/lib/pagination"

type Props = {
  path: string
  params: Record<string, string | number | undefined>
  page: number
  pages: number
}

/** Prev / next links; renders nothing for a single page. */
export function Pagination({ path, params, page, pages }: Props) {
  if (pages <= 1) return null
  const cls = "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium"
  return (
    <nav aria-label="Phân trang" className="flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link href={pageHref(path, params, page - 1)} className={`${cls} hover:bg-muted`}>
          ← Trước
        </Link>
      ) : (
        <span className={`${cls} opacity-40`}>← Trước</span>
      )}
      <span className="text-sm text-muted-foreground">
        Trang {page} / {pages}
      </span>
      {page < pages ? (
        <Link href={pageHref(path, params, page + 1)} className={`${cls} hover:bg-muted`}>
          Sau →
        </Link>
      ) : (
        <span className={`${cls} opacity-40`}>Sau →</span>
      )}
    </nav>
  )
}
