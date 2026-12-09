import { z } from "zod"

export const EVENT_CATEGORIES = [
  "Âm nhạc",
  "Hội thảo",
  "Thể thao",
  "Giải trí",
  "Nghệ thuật",
  "Workshop",
] as const

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, "Tiêu đề tối thiểu 3 ký tự").max(150),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(160)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm a-z, 0-9 và dấu gạch ngang"),
    description: z.string().trim().max(5000),
    location: z.string().trim().min(3, "Vui lòng nhập địa điểm").max(200),
    startTime: z.string().min(1, "Chọn thời gian bắt đầu"),
    endTime: z.string().min(1, "Chọn thời gian kết thúc"),
    bannerUrl: z.union([z.url("URL ảnh không hợp lệ"), z.literal("")]),
    category: z.string().trim().min(2, "Chọn danh mục").max(50),
    status: z.enum(["draft", "published", "cancelled"]),
  })
  .refine((v) => new Date(v.endTime) > new Date(v.startTime), {
    message: "Thời gian kết thúc phải sau thời gian bắt đầu",
    path: ["endTime"],
  })

export type EventInput = z.infer<typeof eventSchema>

export const ticketTypeSchema = z.object({
  eventId: z.guid(),
  name: z.string().trim().min(1, "Nhập tên hạng vé").max(60),
  price: z.number({ error: "Vui lòng nhập số" }).min(0, "Giá không hợp lệ").max(1_000_000_000),
  totalQuantity: z.number({ error: "Vui lòng nhập số" }).int().min(1, "Tối thiểu 1 vé").max(1_000_000),
})

export type TicketTypeInput = z.infer<typeof ticketTypeSchema>

export const ticketTypeUpdateSchema = ticketTypeSchema.extend({ id: z.guid() })

export type TicketTypeUpdateInput = z.infer<typeof ticketTypeUpdateSchema>

export const eventSearchSchema = z.object({
  keyword: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  date: z.iso.date().optional(),
})

export type EventSearchInput = z.infer<typeof eventSearchSchema>
