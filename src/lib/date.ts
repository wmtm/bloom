// All calendar logic works on plain "YYYY-MM-DD" strings, resolved in the user's own time zone,
// so a session logged at 23:30 in Mauritius never lands on the wrong day.
export type ISO = string
let zone = 'Indian/Mauritius'
export function setZone(z: string) {
  try { new Intl.DateTimeFormat('en', { timeZone: z }); zone = z } catch { /* keep the previous valid zone */ }
}
export const getZone = () => zone

export function isoOf(ms: number): ISO {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms))
  const g = (t: string) => p.find(x => x.type === t)!.value
  return `${g('year')}-${g('month')}-${g('day')}`
}
export const today = (): ISO => isoOf(Date.now())
export function clockOf(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms))
}
export const hourNow = () => Number(clockOf(Date.now()).slice(0, 2))

const utc = (d: ISO) => Date.parse(d + 'T00:00:00Z')
export const isISO = (d: unknown): d is ISO => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(utc(d)) && new Date(utc(d)).toISOString().slice(0, 10) === d
export const addDays = (d: ISO, n: number): ISO => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10)
export const diffDays = (a: ISO, b: ISO) => Math.round((utc(b) - utc(a)) / 864e5)
/** 1 = Monday … 7 = Sunday */
export const weekday = (d: ISO) => new Date(utc(d)).getUTCDay() || 7
export const mondayOf = (d: ISO): ISO => addDays(d, 1 - weekday(d))
export const weekDays = (d: ISO): ISO[] => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(d), i))
export function endOfMonth(d: ISO, plus = 0): ISO {
  const [y, m] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m + plus, 0)).toISOString().slice(0, 10)
}
export function fmt(d: ISO, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(new Date(utc(d)))
}
export const short = (d: ISO) => fmt(d, { day: 'numeric', month: 'short' })
export const monthName = (d: ISO) => fmt(d, { month: 'long' })
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export function relDay(d: ISO, now = today()) {
  const n = diffDays(now, d)
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })
}
export function mmss(sec: number) {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
/** Milliseconds for a local wall-clock time in the app's zone. */
export function zonedMs(d: ISO, hhmm: string): number {
  const guess = Date.parse(`${d}T${hhmm}:00Z`)
  const shown = Date.parse(`${isoOf(guess)}T${clockOf(guess)}:00Z`)
  return guess - (shown - guess)
}
