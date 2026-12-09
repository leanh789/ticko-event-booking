import type { Metadata } from "next"
import { Geist, Geist_Mono, Newsreader } from "next/font/google"

import { Toaster } from "@/components/ui/sonner"
import { THEME_INIT_SCRIPT } from "@/lib/theme-script"

import "./globals.css"

const sans = Geist({ variable: "--font-sans", subsets: ["latin", "vietnamese"] })
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
const serif = Newsreader({
  variable: "--font-serif",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
})

export const metadata: Metadata = {
  title: { default: "Ticko — Đặt vé sự kiện", template: "%s · Ticko" },
  description: "Khám phá và đặt vé concert, hội thảo, thể thao với trợ lý AI.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${sans.variable} ${mono.variable} ${serif.variable} h-full antialiased`}
      // The inline script below adds the `dark` class before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background">
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
