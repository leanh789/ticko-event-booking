import "server-only"

import { tool, type InferUITools, type UIMessage } from "ai"
import { z } from "zod"

import { getEventById, getMyBookings, searchEvents } from "@/lib/data/events"
import type { EventWithTickets } from "@/types"

function eventLink(slug: string) {
  return `/events/${slug}`
}

function summarizeEvent(e: EventWithTickets) {
  const prices = e.ticket_types.map((t) => t.price)
  return {
    id: e.id,
    title: e.title,
    category: e.category,
    location: e.location,
    startTime: e.start_time,
    endTime: e.end_time,
    minPrice: prices.length ? Math.min(...prices) : null,
    ticketsAvailable: e.ticket_types.reduce((sum, t) => sum + t.available_quantity, 0),
    url: eventLink(e.slug),
  }
}

/**
 * Tools the assistant may call. Every tool reads real data from Supabase
 * through the request-scoped server client, so RLS applies (e.g.
 * getMyBookings only returns the signed-in user's bookings).
 */
export const chatTools = {
  searchEvents: tool({
    description:
      "Tìm kiếm các sự kiện sắp diễn ra đang mở bán. Dùng khi người dùng hỏi về lịch sự kiện, sự kiện theo chủ đề, địa điểm, ngày hoặc danh mục.",
    inputSchema: z.object({
      keyword: z
        .string()
        .max(100)
        .optional()
        .describe("Từ khoá trong tiêu đề, mô tả hoặc địa điểm, ví dụ: 'festival', 'Hà Nội'"),
      date: z.iso
        .date()
        .optional()
        .describe("Ngày cụ thể dạng YYYY-MM-DD nếu người dùng hỏi theo ngày"),
      category: z
        .string()
        .max(50)
        .optional()
        .describe("Danh mục, ví dụ: 'Âm nhạc', 'Hội thảo', 'Thể thao', 'Giải trí'"),
    }),
    execute: async ({ keyword, date, category }) => {
      const events = await searchEvents({ keyword, date, category }, 10)
      return { count: events.length, events: events.map(summarizeEvent) }
    },
  }),

  getEventDetails: tool({
    description:
      "Lấy chi tiết một sự kiện: mô tả, thời gian, địa điểm, các hạng vé, giá và số vé còn trống.",
    inputSchema: z.object({
      eventId: z.guid().describe("ID sự kiện lấy từ kết quả searchEvents"),
    }),
    execute: async ({ eventId }) => {
      const event = await getEventById(eventId)
      if (!event || event.status !== "published") return { found: false as const }
      return {
        found: true as const,
        ...summarizeEvent(event),
        description: event.description,
        ticketTypes: event.ticket_types.map((t) => ({
          name: t.name,
          price: t.price,
          available: t.available_quantity,
          soldOut: t.available_quantity === 0,
        })),
      }
    },
  }),

  getMyBookings: tool({
    description:
      "Lấy danh sách vé/đơn đặt vé của người dùng đang đăng nhập. Nếu chưa đăng nhập sẽ trả về signedIn=false.",
    inputSchema: z.object({}),
    execute: async () => {
      const { createClient } = await import("@/lib/supabase/server")
      const supabase = await createClient()
      const { data } = await supabase.auth.getClaims()
      if (!data?.claims) return { signedIn: false as const, bookings: [] }

      const bookings = await getMyBookings()
      return {
        signedIn: true as const,
        bookings: bookings.map((b) => ({
          id: b.id,
          status: b.status,
          totalAmount: b.total_amount,
          createdAt: b.created_at,
          event: b.events
            ? { title: b.events.title, startTime: b.events.start_time, url: eventLink(b.events.slug) }
            : null,
          items: b.booking_items.map((i) => ({
            ticketType: i.ticket_types?.name ?? "N/A",
            quantity: i.quantity,
          })),
        })),
      }
    },
  }),
}

export type ChatTools = InferUITools<typeof chatTools>
export type ChatUIMessage = UIMessage<never, never, ChatTools>
