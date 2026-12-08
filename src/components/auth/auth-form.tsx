"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useState, useTransition } from "react"
import { useForm, type FieldValues, type Path } from "react-hook-form"
import { toast } from "sonner"
import type { z } from "zod"

import { login, register } from "@/actions/auth"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginSchema, registerSchema } from "@/lib/validations/auth"
import type { ActionResult } from "@/types"

type Field<T extends FieldValues> = { name: Path<T>; label: string; type: string; autoComplete: string }

function Form<S extends z.ZodType<FieldValues, FieldValues>>({
  schema,
  fields,
  submitLabel,
  onSubmit,
}: {
  schema: S
  fields: Field<z.infer<S>>[]
  submitLabel: string
  onSubmit: (values: z.infer<S>) => Promise<ActionResult<unknown> | void>
}) {
  const [pending, startTransition] = useTransition()
  const [notice, setNotice] = useState<string | null>(null)
  const form = useForm<z.input<S>, unknown, z.infer<S>>({ resolver: zodResolver(schema) })

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setNotice(null)
      const res = await onSubmit(values)
      if (!res) return
      if (!res.ok) {
        toast.error(res.error)
        for (const [key, messages] of Object.entries(res.fieldErrors ?? {})) {
          if (messages?.[0]) form.setError(key as Path<z.input<S>>, { message: messages[0] })
        }
      } else if (
        typeof res.data === "object" &&
        res.data !== null &&
        "needsConfirmation" in res.data &&
        res.data.needsConfirmation
      ) {
        setNotice("Vui lòng kiểm tra email để xác nhận tài khoản, sau đó đăng nhập.")
      }
    }),
  )

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {fields.map((f) => {
        const error = form.formState.errors[f.name]?.message
        return (
          <div key={f.name} className="space-y-1.5">
            <Label htmlFor={f.name}>{f.label}</Label>
            <Input
              id={f.name}
              type={f.type}
              autoComplete={f.autoComplete}
              aria-invalid={Boolean(error)}
              className="h-11 rounded-full px-4"
              {...form.register(f.name as Path<z.input<S>>)}
            />
            {typeof error === "string" && <p className="text-sm text-destructive">{error}</p>}
          </div>
        )
      })}
      {notice && <p className="rounded-2xl bg-muted px-4 py-3 text-sm">{notice}</p>}
      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-full bg-foreground text-sm font-semibold text-background disabled:opacity-50"
      >
        {pending ? "Đang xử lý…" : submitLabel}
      </button>
    </form>
  )
}

export function LoginForm({ next }: { next?: string }) {
  return (
    <>
      <Form
        schema={loginSchema}
        submitLabel="Đăng nhập"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Mật khẩu", type: "password", autoComplete: "current-password" },
        ]}
        onSubmit={(values) => login(values, next)}
      />
      <p className="text-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-semibold text-foreground underline underline-offset-4">
          Đăng ký
        </Link>
      </p>
    </>
  )
}

export function RegisterForm() {
  return (
    <>
      <Form
        schema={registerSchema}
        submitLabel="Tạo tài khoản"
        fields={[
          { name: "fullName", label: "Họ và tên", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Mật khẩu", type: "password", autoComplete: "new-password" },
        ]}
        onSubmit={(values) => register(values)}
      />
      <p className="text-center text-sm text-muted-foreground">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-semibold text-foreground underline underline-offset-4">
          Đăng nhập
        </Link>
      </p>
    </>
  )
}
