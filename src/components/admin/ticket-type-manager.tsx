"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Pencil, Trash2, X } from "lucide-react"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { createTicketType, deleteTicketType, updateTicketType } from "@/actions/events"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatPrice } from "@/lib/format"
import { ticketTypeSchema, ticketTypeUpdateSchema, type TicketTypeInput } from "@/lib/validations/event"
import type { TicketType } from "@/types"

export function TicketTypeManager({ eventId, tickets }: { eventId: string; tickets: TicketType[] }) {
  const [pending, startTransition] = useTransition()
  const [editing, setEditing] = useState<{ id: string; name: string; price: string; totalQuantity: string } | null>(null)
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

  function startEdit(t: TicketType) {
    setEditing({ id: t.id, name: t.name, price: String(t.price), totalQuantity: String(t.total_quantity) })
  }

  function onSaveEdit() {
    if (!editing) return
    const parsed = ticketTypeUpdateSchema.safeParse({
      id: editing.id,
      eventId,
      name: editing.name,
      price: Number(editing.price),
      totalQuantity: Number(editing.totalQuantity),
    })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ")
      return
    }
    startTransition(async () => {
      const res = await updateTicketType(parsed.data)
      if (!res.ok) return void toast.error(res.error)
      toast.success("Đã cập nhật hạng vé")
      setEditing(null)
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
              {tickets.map((t) =>
                editing?.id === t.id ? (
                  <tr key={t.id} className="border-t bg-muted/30">
                    <td className="px-4 py-2">
                      <Input
                        aria-label="Tên hạng vé"
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Input
                        aria-label="Giá"
                        type="number"
                        min={0}
                        step={1000}
                        value={editing.price}
                        onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Input
                        aria-label="Tổng số lượng"
                        type="number"
                        min={t.total_quantity - t.available_quantity}
                        value={editing.totalQuantity}
                        onChange={(e) => setEditing({ ...editing, totalQuantity: e.target.value })}
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Đã bán/giữ {t.total_quantity - t.available_quantity}
                      </p>
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={onSaveEdit}
                        disabled={pending}
                        aria-label="Lưu"
                        className="mr-3 text-emerald-700 dark:text-emerald-400 disabled:opacity-50"
                      >
                        <Check className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        disabled={pending}
                        aria-label="Huỷ sửa"
                        className="text-muted-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr key={t.id} className="border-t">
                    <td className="px-4 py-2 font-medium">{t.name}</td>
                    <td className="px-4 py-2">{formatPrice(t.price)}</td>
                    <td className="px-4 py-2 tabular-nums">
                      {t.available_quantity} / {t.total_quantity}
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        disabled={pending}
                        aria-label={`Sửa ${t.name}`}
                        className="mr-3 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="size-4" />
                      </button>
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
                ),
              )}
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
