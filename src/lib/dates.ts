const DAY_MS = 24 * 60 * 60 * 1000

const twoDigits = (n: number) => String(n).padStart(2, '0')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function monthAndDay(day: string) {
  return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`
}

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function fullMonth(day: string) {
  return `${FULL_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function weekdayAndDate(day: string) {
  return `${WEEKDAY_NAMES[new Date(msOfDay(day)).getUTCDay()]}, ${monthAndDay(day)}`
}

export function yearIfDifferent(day: string, today: string) {
  const year = day.slice(0, 4)
  return today.startsWith(year) ? '' : `, ${year}`
}

export function formatCreatedAt(iso: string) {
  const date = new Date(iso)
  const hours = date.getHours()
  const time = `${hours % 12 || 12}:${twoDigits(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`
  return `Created ${monthAndDay(localDay(date.getTime()))}, ${time}`
}

export function localDay(ms: number) {
  const date = new Date(ms)
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
}

export const msOfDay = (day: string) => Date.parse(`${day}T00:00:00Z`)

export const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function isValidDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const ms = msOfDay(value)
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value)
}

export const addDays = (day: string, days: number) => dayOf(msOfDay(day) + days * DAY_MS)

export function daysBetween(from: string, until: string) {
  return Math.round((msOfDay(until) - msOfDay(from)) / DAY_MS)
}

export function daysPending(task: { completed: boolean; createdAt: string }, nowMs: number) {
  if (task.completed) return null
  const passed = nowMs - Date.parse(task.createdAt)
  if (passed < DAY_MS) return null
  return Math.floor(passed / DAY_MS)
}

const MONTHS_KEPT = 12

// Para os históricos, em que cada registro tem o momento em `at`
export function discardOld<T extends { at: string }>(records: readonly T[], now: number) {
  const limit = new Date(now)
  limit.setMonth(limit.getMonth() - MONTHS_KEPT)
  return records.filter(({ at }) => Date.parse(at) > limit.getTime())
}
