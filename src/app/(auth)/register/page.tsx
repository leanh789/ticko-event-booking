import type { Metadata } from "next"

import { RegisterForm } from "@/components/auth/auth-form"

export const metadata: Metadata = { title: "Đăng ký" }

export default function RegisterPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-5xl tracking-tight">Tạo tài khoản</h1>
        <p className="mt-2 text-muted-foreground">Miễn phí — chỉ mất 30 giây.</p>
      </div>
      <RegisterForm />
    </>
  )
}
