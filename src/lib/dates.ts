const DAY_MS = 24 * 60 * 60 * 1000

const twoDigits = (n: number) => String(n).padStart(2, '0')

const ENGLISH = 'en-US'

type DateFormat = Intl.DateTimeFormatOptions

// Criar um formatador custa caro, e o calendário mostra 42 dias de uma vez
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatterOf(locale: string, options: DateFormat) {
  const key = locale + JSON.stringify(options)
  const known = formatters.get(key)
  if (known) return known
  const created = new Intl.DateTimeFormat(locale, options)
  // O fuso do aparelho pode mudar com o app aberto, então a hora local não é guardada
  if (options.timeZone) formatters.set(key, created)
  return created
}

// O navegador põe um ponto depois de "qua" e "dez", e um espaço estreito antes de AM e PM. Nenhum dos dois entra na tela
const format = (ms: number, locale: string, options: DateFormat) =>
  formatterOf(locale, options).format(ms).replaceAll('.', '').replaceAll('\u202f', ' ')

const formatDay = (day: string, locale: string, options: DateFormat) =>
  format(msOfDay(day), locale, { ...options, timeZone: 'UTC' })

export const monthAndDay = (day: string, locale = ENGLISH) => formatDay(day, locale, { month: 'short', day: 'numeric' })

export const fullMonth = (day: string, locale = ENGLISH) => formatDay(day, locale, { month: 'long', year: 'numeric' })

export const weekdayAndDate = (day: string, locale = ENGLISH) =>
  `${formatDay(day, locale, { weekday: 'short' })}, ${monthAndDay(day, locale)}`

// Os dias curtos, a partir de domingo. 04/01/1970 foi um domingo
export const weekdays = (locale = ENGLISH) =>
  [3, 4, 5, 6, 7, 8, 9].map((days) => format(days * DAY_MS, locale, { weekday: 'short', timeZone: 'UTC' }))

// Em português, dias e meses são minúsculos no meio da frase
export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function yearIfDifferent(day: string, today: string, locale = ENGLISH) {
  const year = day.slice(0, 4)
  if (today.startsWith(year)) return ''
  return (locale.startsWith('pt') ? ' de ' : ', ') + year
}

export function dateAndTime(iso: string, locale = ENGLISH) {
  const ms = Date.parse(iso)
  const time = format(ms, locale, { hour: locale === ENGLISH ? 'numeric' : '2-digit', minute: '2-digit' })
  return `${monthAndDay(localDay(ms), locale)}, ${time}`
}

export const formatCreatedAt = (iso: string) => `Created ${dateAndTime(iso)}`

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
