// How dates, times and money look on screen. Every day and time is Bangladesh time, like on the server.

const ZONE = 'Asia/Dhaka'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SYMBOLS: Record<string, string> = { BDT: '৳', USD: '$', EUR: '€', GBP: '£' }

/** The Bangladesh date of a moment, as "yyyy-MM-dd". */
export const localDate = (moment: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(moment)

export const today = () => localDate(new Date())

/** "2026-12-23" plus some days. */
export function addDays(date: string, days: number) {
  const moment = new Date(`${date}T00:00:00Z`)
  moment.setUTCDate(moment.getUTCDate() + days)
  return moment.toISOString().slice(0, 10)
}

/** Whole days from one date to another. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** The usual reminder day: a week after applying, or today when that has already passed. */
export const followUpDay = (appliedOn: string) => {
  const day = addDays(appliedOn, 7)
  return day < today() ? today() : day
}

/** "23 Dec 2026" */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** "23 Dec" */
export const formatDayMonth = (date: string) => formatDate(date).replace(/ \d+$/, '')

/** "3:30 PM" */
export const formatTime = (utc: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' }).format(new Date(utc)).replace(/\s/g, ' ')

/** "Today", "Tomorrow", "Yesterday", "23 Dec", or with the year when it is another year. */
export function formatDay(date: string) {
  const days = daysBetween(today(), date)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return date.slice(0, 4) === today().slice(0, 4) ? formatDayMonth(date) : formatDate(date)
}

/** "Today, 3:30 PM" */
export const formatWhen = (utc: string) => `${formatDay(localDate(new Date(utc)))}, ${formatTime(utc)}`

/** A Bangladesh date and "HH:mm" time as a UTC moment. */
export const toUtc = (date: string, time: string) => new Date(`${date}T${time}:00+06:00`).toISOString()

/** The Bangladesh clock time of a moment as "HH:mm", for a time field. */
export const localTime = (utc: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(utc))

/** "৳25,000" */
export const formatMoney = (amount: number, currency: string) =>
  `${SYMBOLS[currency] ?? ''}${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

/** "৳ BDT" */
export const currencyName = (currency: string) => `${SYMBOLS[currency] ?? ''} ${currency}`.trim()

/** "৳25,000 – ৳35,000 / month", or null when no salary is known. */
export function formatSalary(min: number | null, max: number | null, currency: string) {
  if (min === null && max === null) return null
  if (min !== null && max !== null && min !== max) return `${formatMoney(min, currency)} – ${formatMoney(max, currency)} / month`
  const amount = `${formatMoney((min ?? max)!, currency)} / month`
  if (max === null) return `From ${amount}`
  return min === null ? `Up to ${amount}` : amount
}

/** "1 row", "2 rows" */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export const isPast = (utc: string) => new Date(utc) <= new Date()

/** The number in a text field, or null when it is empty. People type "25,000", so commas and spaces are fine. */
export const toNumber = (text: string) =>
  text.trim() === '' ? null : Number(text.replace(/[,\s]/g, '').replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6)))

/** "Wednesday, 23 December" */
export const formatLongDay = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(date)).replace(/^(\w+) /, '$1, ')

/** "Sat 26 Dec" */
export const formatWeekday = (date: string) =>
  `${new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short' }).format(new Date(date))} ${formatDayMonth(date)}`

/** "83.3%", or a dash when there is no rate yet. */
export const formatRate = (rate: number | null) => (rate === null ? '–' : `${rate.toFixed(1)}%`)

/** "৳25,000–35,000", "From ৳25,000", or null when no salary is known. */
export function formatPay(min: number | null, max: number | null, currency: string) {
  if (min !== null && max !== null && min !== max) return `${formatMoney(min, currency)}–${formatMoney(max, '')}`
  if (min === null && max === null) return null
  const amount = formatMoney((min ?? max)!, currency)
  return max === null ? `From ${amount}` : min === null ? `Up to ${amount}` : amount
}

/** "23 Dec", or with the year when it is another year and the date is long ago or far away. */
export const formatShort = (date: string) => (Math.abs(daysBetween(today(), date)) > 180 ? formatDate(date) : formatDayMonth(date))

/** "3:00 to 4:15 PM", or "11:00 AM to 12:30 PM". */
export function formatTimeRange(startsAtUtc: string, minutes: number) {
  const start = formatTime(startsAtUtc)
  const end = formatTime(new Date(Date.parse(startsAtUtc) + minutes * 60_000).toISOString())
  return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start} to ${end}`
}

/** "Monday" */
export const formatDayName = (date: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long' }).format(new Date(date))

const CLOSE_DAYS = 5

/** True when a date has passed or comes within a few days, so it is shown in red. */
export const isClose = (date: string) => daysBetween(today(), date) <= CLOSE_DAYS

/** "December 2026" */
export const formatMonth = (date: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(date))

/** The days a calendar page shows for a month ("2026-12"): whole weeks, Sunday to Saturday. */
export function daysOfMonth(month: string) {
  const firstDay = `${month}-01`
  const before = new Date(firstDay).getUTCDay()
  const daysInMonth = Number(addDays(`${addDays(firstDay, 31).slice(0, 7)}-01`, -1).slice(8))
  return Array.from({ length: Math.ceil((before + daysInMonth) / 7) * 7 }, (_, index) => addDays(firstDay, index - before))
}
