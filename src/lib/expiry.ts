// Days-to-expiry, counted in Indonesian (WIB, UTC+7) calendar days. Workers run in UTC,
// so counting from UTC midnight would flip "tomorrow" to "today" at 07:00 WIB.

const DAY_MS = 24 * 60 * 60 * 1000
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

function wibDayNumber(date: Date): number {
  return Math.floor((date.getTime() + WIB_OFFSET_MS) / DAY_MS)
}

/** Whole calendar days from `now` until `date`: 0 = today, 1 = tomorrow, -1 = yesterday. */
export function daysUntil(date: Date | string | null | undefined, now: Date = new Date()): number | null {
  if (!date) return null
  const target = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(target.getTime())) return null
  return wibDayNumber(target) - wibDayNumber(now)
}

/** 00:00 WIB of the day `offsetDays` from today, as a Date (for database range filters) */
export function wibDayStart(offsetDays: number, now: Date = new Date()): Date {
  return new Date((wibDayNumber(now) + offsetDays) * DAY_MS - WIB_OFFSET_MS)
}
