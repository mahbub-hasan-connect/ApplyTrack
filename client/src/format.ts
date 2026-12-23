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

/** "৳25,000" */
export const formatMoney = (amount: number, currency: string) =>
  `${SYMBOLS[currency] ?? ''}${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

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
