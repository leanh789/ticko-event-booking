import type { Metadata } from "next"
import { Suspense } from "react"

import { LoginForm } from "@/components/auth/auth-form"

export const metadata: Metadata = { title: "Đăng nhập" }

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <div>
        <h1 className="font-display text-5xl tracking-tight">Chào mừng trở lại</h1>
        <p className="mt-2 text-muted-foreground">Đăng nhập để đặt vé và xem vé của bạn.</p>
      </div>
      <Suspense fallback={<LoginForm />}>
        <LoginWithNext searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function LoginWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams
  return <LoginForm next={typeof next === "string" ? next : undefined} />
}
