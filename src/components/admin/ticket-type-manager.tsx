"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Trash2 } from "lucide-react"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { createTicketType, deleteTicketType } from "@/actions/events"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatPrice } from "@/lib/format"
import { ticketTypeSchema, type TicketTypeInput } from "@/lib/validations/event"
import type { TicketType } from "@/types"

export function TicketTypeManager({ eventId, tickets }: { eventId: string; tickets: TicketType[] }) {
  const [pending, startTransition] = useTransition()
  const form = useForm<TicketTypeInput>({
    resolver: zodResolver(ticketTypeSchema),
    defaultValues: { eventId, name: "", price: 0, totalQuantity: 100 },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = await createTicketType(values)
      if (!res.ok) return void toast.error(res.error)
      toast.success("Đã thêm hạng vé")
      form.reset({ eventId, name: "", price: 0, totalQuantity: 100 })
    }),
  )

  function onDelete(id: string) {
    if (!confirm("Xoá hạng vé này?")) return
    startTransition(async () => {
      const res = await deleteTicketType(id, eventId)
      if (!res.ok) toast.error(res.error)
      else toast.success("Đã xoá hạng vé")
    })
  }

  return (
    <div className="space-y-5">
      {tickets.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Hạng vé</th>
                <th className="px-4 py-2 font-medium">Giá</th>
                <th className="px-4 py-2 font-medium">Còn / Tổng</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="px-4 py-2 font-medium">{t.name}</td>
                  <td className="px-4 py-2">{formatPrice(t.price)}</td>
                  <td className="px-4 py-2 tabular-nums">
                    {t.available_quantity} / {t.total_quantity}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(t.id)}
                      disabled={pending}
                      aria-label={`Xoá ${t.name}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có hạng vé nào.</p>
      )}

      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" noValidate>
        <input type="hidden" {...form.register("eventId")} />
        <div className="space-y-1.5">
          <Label htmlFor="tt-name">Tên hạng vé</Label>
          <Input id="tt-name" placeholder="VIP" {...form.register("name")} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tt-price">Giá (VND)</Label>
          <Input id="tt-price" type="number" min={0} step={1000} {...form.register("price", { valueAsNumber: true })} />
          {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tt-qty">Số lượng</Label>
          <Input id="tt-qty" type="number" min={1} {...form.register("totalQuantity", { valueAsNumber: true })} />
          {errors.totalQuantity && <p className="text-xs text-destructive">{errors.totalQuantity.message}</p>}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50"
        >
          Thêm
        </button>
      </form>
    </div>
  )
}
