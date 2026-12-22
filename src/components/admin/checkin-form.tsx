"use client"

import { CheckCircle2, ScanLine, XCircle } from "lucide-react"
import { useRef, useState, useTransition, type FormEvent } from "react"

import { checkInTicket } from "@/actions/admin"
import { formatDateTimeSeconds, formatPrice } from "@/lib/format"
import type { CheckInResult } from "@/lib/validations/checkin"
import { cn } from "@/lib/utils"

const STATUS_UI: Record<Exclude<CheckInResult["status"], "FORBIDDEN">, { title: string; ok: boolean }> = {
  OK: { title: "Hợp lệ — cho vào", ok: true },
  ALREADY_USED: { title: "Vé đã được sử dụng", ok: false },
  NOT_PAID: { title: "Vé chưa thanh toán / đã huỷ", ok: false },
  NOT_FOUND: { title: "Không tìm thấy vé", ok: false },
}

export function CheckInForm() {
  const [code, setCode] = useState("")
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = code.trim()
    if (!value) return
    startTransition(async () => {
      const res = await checkInTicket(value)
      if (res.ok) {
        setResult(res.data)
        setError(null)
      } else {
        setResult(null)
        setError(res.error)
      }
      setCode("")
      inputRef.current?.focus()
    })
  }

  const ui = result && result.status !== "FORBIDDEN" ? STATUS_UI[result.status] : null

  return (
    <div className="max-w-xl space-y-6">
      <form onSubmit={submit} className="flex gap-2">
        <input
          ref={inputRef}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Quét hoặc nhập mã QR (EVT-…)"
          aria-label="Mã QR của vé"
          autoComplete="off"
          className="h-12 flex-1 rounded-full border bg-background px-5 font-mono text-sm"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-40"
        >
          <ScanLine className="size-4" /> Soát vé
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {result && ui && (
        <div
          role="status"
          className={cn(
            "space-y-3 rounded-[28px] border p-6",
            ui.ok
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-destructive/40 bg-destructive/10",
          )}
        >
          <p
            className={cn(
              "flex items-center gap-2 text-lg font-semibold",
              ui.ok ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
            )}
          >
            {ui.ok ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
            {ui.title}
          </p>
          {result.event_title && (
            <dl className="space-y-1 text-sm">
              <div><dt className="inline text-muted-foreground">Sự kiện: </dt><dd className="inline font-medium">{result.event_title}</dd></div>
              <div><dt className="inline text-muted-foreground">Khách: </dt><dd className="inline">{result.buyer_name ?? "Khách"}</dd></div>
              <div>
                <dt className="inline text-muted-foreground">Vé: </dt>
                <dd className="inline">{(result.items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(", ")}</dd>
              </div>
              {result.total_amount != null && (
                <div><dt className="inline text-muted-foreground">Tổng: </dt><dd className="inline">{formatPrice(result.total_amount)}</dd></div>
              )}
              {result.checked_in_at && (
                <div>
                  <dt className="inline text-muted-foreground">Soát lúc: </dt>
                  <dd className="inline">{formatDateTimeSeconds(result.checked_in_at)}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      )}
    </div>
  )
}
