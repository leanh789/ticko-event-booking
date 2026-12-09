const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
})

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

const dateShort = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

const dateTimeSeconds = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

export const formatPrice = (value: number) => currency.format(value)
export const formatDateTimeSeconds = (iso: string) => dateTimeSeconds.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso))

export function minPrice(tickets: { price: number }[]): number | null {
  if (tickets.length === 0) return null
  return Math.min(...tickets.map((t) => t.price))
}

/** Convert an ISO timestamp to the value format of <input type="datetime-local"> (VN time). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 16)
}

/** Interpret a datetime-local value as Vietnam time and return ISO (UTC). */
export function fromDateTimeLocal(value: string): string {
  return new Date(`${value}:00+07:00`).toISOString()
}
