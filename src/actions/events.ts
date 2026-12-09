"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireAdmin } from "@/lib/auth"
import { fromDateTimeLocal } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"
import { eventSchema, ticketTypeSchema, ticketTypeUpdateSchema } from "@/lib/validations/event"
import type { ActionResult } from "@/types"

function revalidateEvents(slug?: string) {
  revalidatePath("/")
  revalidatePath("/events")
  revalidatePath("/admin", "layout")
  if (slug) revalidatePath(`/events/${slug}`)
}

function toRow(data: z.infer<typeof eventSchema>) {
  return {
    title: data.title,
    slug: data.slug,
    description: data.description || null,
    location: data.location,
    start_time: fromDateTimeLocal(data.startTime),
    end_time: fromDateTimeLocal(data.endTime),
    banner_url: data.bannerUrl || null,
    category: data.category,
    status: data.status,
  }
}

function dbError(message: string, code?: string): string {
  if (code === "23505") return "Slug đã tồn tại, vui lòng chọn slug khác"
  return message
}

export async function createEvent(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAdmin()
  const parsed = eventSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .insert(toRow(parsed.data))
    .select("id")
    .single()
  if (error) return { ok: false, error: dbError(error.message, error.code) }

  revalidateEvents(parsed.data.slug)
  redirect(`/admin/events/${data.id}`)
}

export async function updateEvent(id: unknown, input: unknown): Promise<ActionResult> {
  await requireAdmin()
  const eventId = z.guid().safeParse(id)
  const parsed = eventSchema.safeParse(input)
  if (!eventId.success) return { ok: false, error: "ID sự kiện không hợp lệ" }
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("events").update(toRow(parsed.data)).eq("id", eventId.data)
  if (error) return { ok: false, error: dbError(error.message, error.code) }

  revalidateEvents(parsed.data.slug)
  return { ok: true, data: undefined }
}

export async function deleteEvent(id: unknown): Promise<ActionResult> {
  await requireAdmin()
  const eventId = z.guid().safeParse(id)
  if (!eventId.success) return { ok: false, error: "ID sự kiện không hợp lệ" }

  const supabase = await createClient()
  const { error } = await supabase.from("events").delete().eq("id", eventId.data)
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23503"
          ? "Sự kiện đã có đơn đặt vé — hãy chuyển trạng thái sang 'cancelled' thay vì xoá"
          : error.message,
    }
  }

  revalidateEvents()
  redirect("/admin/events")
}

export async function createTicketType(input: unknown): Promise<ActionResult> {
  await requireAdmin()
  const parsed = ticketTypeSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("ticket_types").insert({
    event_id: parsed.data.eventId,
    name: parsed.data.name,
    price: parsed.data.price,
    total_quantity: parsed.data.totalQuantity,
    available_quantity: parsed.data.totalQuantity,
  })
  if (error) return { ok: false, error: error.message }

  revalidatePath(`/admin/events/${parsed.data.eventId}`)
  revalidateEvents()
  return { ok: true, data: undefined }
}

export async function deleteTicketType(id: unknown, eventId: unknown): Promise<ActionResult> {
  await requireAdmin()
  const ids = z.object({ id: z.guid(), eventId: z.guid() }).safeParse({ id, eventId })
  if (!ids.success) return { ok: false, error: "ID không hợp lệ" }

  const supabase = await createClient()
  const { error } = await supabase.from("ticket_types").delete().eq("id", ids.data.id)
  if (error) {
    return {
      ok: false,
      error: error.code === "23503" ? "Hạng vé đã có người đặt, không thể xoá" : error.message,
    }
  }

  revalidatePath(`/admin/events/${ids.data.eventId}`)
  revalidateEvents()
  return { ok: true, data: undefined }
}

/**
 * Edit a ticket type's name / price / total. Goes through the
 * `update_ticket_type` RPC so available_quantity shifts by the same delta
 * and can never drop below what is already sold or held.
 */
export async function updateTicketType(input: unknown): Promise<ActionResult> {
  await requireAdmin()
  const parsed = ticketTypeUpdateSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ", fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc("update_ticket_type", {
    p_id: parsed.data.id,
    p_name: parsed.data.name,
    p_price: parsed.data.price,
    p_total_quantity: parsed.data.totalQuantity,
  })
  if (error) {
    if (error.message.startsWith("TOTAL_BELOW_SOLD:")) {
      const sold = error.message.slice("TOTAL_BELOW_SOLD:".length)
      return { ok: false, error: `Đã bán/giữ ${sold} vé — tổng số lượng không được nhỏ hơn ${sold}` }
    }
    if (error.message === "NOT_ADMIN") return { ok: false, error: "Bạn không có quyền quản trị" }
    return { ok: false, error: error.message }
  }

  revalidatePath(`/admin/events/${parsed.data.eventId}`)
  revalidateEvents()
  return { ok: true, data: undefined }
}
