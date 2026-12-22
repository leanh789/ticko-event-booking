import type { Metadata } from "next"

import { CheckInForm } from "@/components/admin/checkin-form"

export const metadata: Metadata = { title: "Soát vé" }

export default function AdminCheckInPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-5xl tracking-tight">Soát vé</h1>
        <p className="text-sm text-muted-foreground">
          Quét mã QR bằng máy quét (máy quét gõ mã rồi Enter) hoặc nhập tay. Mỗi vé chỉ vào được một lần.
        </p>
      </div>
      <CheckInForm />
    </div>
  )
}
