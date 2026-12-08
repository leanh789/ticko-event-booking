import Link from "next/link"

import { Logo } from "./logo"

export function Footer() {
  return (
    <footer className="mx-auto mt-auto w-full max-w-[1400px] px-5 pt-10 pb-24 sm:pb-10 md:px-10">
      <div className="flex flex-col gap-6 border-t pt-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <Logo className="text-base" />
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/events" className="hover:text-foreground">Sự kiện</Link>
          <Link href="/my-tickets" className="hover:text-foreground">Vé của tôi</Link>
          <a href="mailto:support@ticko.vn" className="hover:text-foreground">Hỗ trợ</a>
        </nav>
        <p>© Ticko. Đặt vé thông minh cùng AI.</p>
      </div>
    </footer>
  )
}
