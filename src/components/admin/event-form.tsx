"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { createEvent, deleteEvent, updateEvent } from "@/actions/events"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { EVENT_CATEGORIES, eventSchema, type EventInput } from "@/lib/validations/event"

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

export function EventForm({ eventId, defaultValues }: { eventId?: string; defaultValues?: EventInput }) {
  const [pending, startTransition] = useTransition()
  const form = useForm<EventInput>({
    resolver: zodResolver(eventSchema),
    defaultValues: defaultValues ?? {
      title: "",
      slug: "",
      description: "",
      location: "",
      startTime: "",
      endTime: "",
      bannerUrl: "",
      category: EVENT_CATEGORIES[0],
      status: "draft",
    },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = eventId ? await updateEvent(eventId, values) : await createEvent(values)
      if (!res.ok) {
        toast.error(res.error)
        for (const [key, msgs] of Object.entries(res.fieldErrors ?? {})) {
          if (msgs?.[0]) form.setError(key as keyof EventInput, { message: msgs[0] })
        }
        return
      }
      toast.success("Đã lưu sự kiện")
    }),
  )

  function onDelete() {
    if (!eventId || !confirm("Xoá sự kiện này? Hành động không thể hoàn tác.")) return
    startTransition(async () => {
      const res = await deleteEvent(eventId)
      if (res && !res.ok) toast.error(res.error)
    })
  }

  const err = (name: keyof EventInput) =>
    errors[name]?.message ? <p className="text-sm text-destructive">{errors[name]?.message}</p> : null

  return (
    <form onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2" noValidate>
      <div className="space-y-1.5 md:col-span-2">
        <Label htmlFor="title">Tiêu đề</Label>
        <Input
          id="title"
          {...form.register("title", {
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
              if (!eventId && !form.getFieldState("slug").isDirty) {
                form.setValue("slug", slugify(e.target.value))
              }
            },
          })}
        />
        {err("title")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" {...form.register("slug")} />
        {err("slug")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="category">Danh mục</Label>
        <select id="category" className={selectClass} {...form.register("category")}>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {err("category")}
      </div>
      <div className="space-y-1.5 md:col-span-2">
        <Label htmlFor="description">Mô tả</Label>
        <Textarea id="description" rows={5} {...form.register("description")} />
        {err("description")}
      </div>
      <div className="space-y-1.5 md:col-span-2">
        <Label htmlFor="location">Địa điểm</Label>
        <Input id="location" {...form.register("location")} />
        {err("location")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="startTime">Bắt đầu (giờ VN)</Label>
        <Input id="startTime" type="datetime-local" {...form.register("startTime")} />
        {err("startTime")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="endTime">Kết thúc (giờ VN)</Label>
        <Input id="endTime" type="datetime-local" {...form.register("endTime")} />
        {err("endTime")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bannerUrl">Ảnh banner (URL)</Label>
        <Input id="bannerUrl" placeholder="https://…" {...form.register("bannerUrl")} />
        {err("bannerUrl")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="status">Trạng thái</Label>
        <select id="status" className={selectClass} {...form.register("status")}>
          <option value="draft">Nháp</option>
          <option value="published">Công khai</option>
          <option value="cancelled">Đã huỷ</option>
        </select>
        {err("status")}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50"
        >
          {pending ? "Đang lưu…" : eventId ? "Lưu thay đổi" : "Tạo sự kiện"}
        </button>
        {eventId && (
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="text-sm font-medium text-destructive hover:underline"
          >
            Xoá sự kiện
          </button>
        )}
      </div>
    </form>
  )
}
