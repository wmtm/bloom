import { addDays, clockOf, isoOf, today, weekday, zonedMs, type ISO } from './date'
import { assessmentSlots, isTraining, plannedFor, template } from './programme'
import { get, update } from './store'
import type { State } from './types'

export const REMINDERS: { id: string; name: string; hint: string; title: string; text: string }[] = [
  { id: 'workout', name: 'Before your workout', hint: 'On training days', title: 'A little time for yourself today?', text: 'A short session counts, too.' },
  { id: 'review', name: 'Weekly review', hint: 'On Sundays', title: 'Sunday reset', text: 'What are you proud of this week?' },
  { id: 'assessment', name: 'Monthly check-in', hint: 'Measurements and photos, if you like', title: 'A page for your journal', text: 'A quiet moment to see how far you’ve come.' },
  { id: 'bag', name: 'Gym bag', hint: 'The evening before training', title: 'Gym bag ready?', text: 'Your gym bag and your future self are waiting.' },
  { id: 'water', name: 'A glass of water', hint: 'Once a day', title: 'Fancy a glass of water?', text: 'One for you, one for the plant.' },
  { id: 'supplements', name: 'Supplements', hint: 'Only if you use any', title: 'A small reminder', text: 'Your supplements, if you’re taking them today.' },
]
export const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export function isQuiet(s: State, t: string) {
  const { from, to } = s.settings.quiet, a = mins(from), b = mins(to), x = mins(t)
  return a === b ? false : a < b ? x >= a && x < b : x >= a || x < b
}
/** A reminder set during quiet hours waits until they end. */
export const effective = (s: State, id: string) => { const t = s.settings.reminders[id].time; return isQuiet(s, t) ? s.settings.quiet.to : t }

export function applies(s: State, id: string, d: ISO): boolean {
  const trains = (x: ISO) => plannedFor(s, x).some(p => isTraining(s, p.template))
  switch (id) {
    case 'workout': return trains(d) && !s.workouts.some(w => w.date === d)
    case 'bag': return trains(addDays(d, 1))
    case 'review': return d >= s.settings.start && weekday(d) === 7
    case 'assessment': return assessmentSlots(s.settings.start, d).some(a => a.date === d)
    case 'supplements': return s.supplements.some(x => x.on)
    default: return true
  }
}
export type Support = 'on' | 'ask' | 'denied' | 'install' | 'none'
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export function support(): Support {
  if (!('Notification' in window)) return isIOS() && !standalone() ? 'install' : 'none'
  return Notification.permission === 'granted' ? 'on' : Notification.permission === 'denied' ? 'denied' : 'ask'
}
/** Runs while Bloom is open. There is no push server, so a closed app relies on the calendar file instead. */
export async function tick() {
  if (support() !== 'on') return
  const s = get(), d = today(), now = mins(clockOf(Date.now()))
  if (!s.ready || s.active || isQuiet(s, clockOf(Date.now()))) return
  for (const r of REMINDERS) {
    if (!s.settings.reminders[r.id]?.on || !applies(s, r.id, d)) continue
    const t = mins(effective(s, r.id)), key = `${r.id}-${d}`
    if (now < t || now > t + 30 || s.notified[key]) continue
    update(x => { x.notified = Object.fromEntries([...Object.entries(x.notified), [key, Date.now()]].slice(-40)) })
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(r.title, { body: r.text, icon: 'icon-192.png', tag: key })
    else new Notification(r.title, { body: r.text })
  }
}

const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
const fold = (l: string) => { const o: string[] = []; let c = ''; for (const ch of l) { if (new TextEncoder().encode(c + ch).length > 73) { o.push(c); c = ' ' } c += ch } return [...o, c].join('\r\n') }
export function calendar(s: State, from: ISO = today(), days = 98): string {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bloom//Personal programme//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Bloom']
  const ev = (uid: string, at: number, len: number, title: string, text: string, alarm: number | null) => {
    L.push('BEGIN:VEVENT', `UID:${uid}@bloom.app`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(at + len * 6e4)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(text)}`)
    if (alarm != null) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(text)}`, `TRIGGER:-PT${alarm}M`, 'END:VALARM')
    L.push('END:VEVENT')
  }
  const on = (id: string) => s.settings.reminders[id]?.on
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i)
    for (const p of plannedFor(s, d)) if (isTraining(s, p.template)) {
      const t = template(s, p.template), at = zonedMs(d, s.settings.time)
      const lead = Math.round((at - zonedMs(d, effective(s, 'workout'))) / 6e4)
      ev('workout-' + p.from, at, t.mins, `Bloom: ${t.title}`, on('workout') ? 'A little time for yourself today? A short session counts, too.' : t.focus, on('workout') && lead >= 0 ? lead : null)
    }
    for (const r of REMINDERS) if (r.id !== 'workout' && on(r.id) && applies(s, r.id, d)) ev(`${r.id}-${d}`, zonedMs(d, effective(s, r.id)), 10, `Bloom: ${r.title}`, r.text, 0)
  }
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}
export { isoOf }
