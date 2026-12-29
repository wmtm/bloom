import { addDays, mondayOf, weekDays, type ISO } from './date'
import { swims, walks } from './garden'
import { isTraining, progress, weekSummary } from './programme'
import type { Intensity, Review, State } from './types'

const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const w = (n: number, one: string, many = one + 's') => `${words[n] ?? n} ${n === 1 ? one : many}`
const avg = (x: number[]) => x.length ? Math.round(x.reduce((a, b) => a + b, 0) / x.length) : null

export function weekFacts(s: State, date: ISO) {
  const days = weekDays(date), inWeek = (d: ISO) => days.includes(d)
  const ck = (k: string) => avg(days.map(d => s.days[d]?.checkin?.[k]).filter((x): x is number => x != null))
  return {
    workouts: weekSummary(s, date).done.length,
    swims: swims(s).filter(x => inWeek(x.date)).length,
    walkDays: new Set(walks(s).filter(x => inWeek(x.date)).map(x => x.date)).size,
    rests: days.filter(d => s.days[d]?.rested).length,
    energy: ck('energy'), stress: ck('stress'), sleep: ck('sleep'), hunger: ck('hunger'), soreness: ck('soreness'),
    hurt: s.workouts.some(x => inWeek(x.date) && x.items.some(i => i.hurt)),
    prevEnergy: avg(weekDays(addDays(date, -7)).map(d => s.days[d]?.checkin?.energy).filter((x): x is number => x != null)),
  }
}
export function summarise(s: State, r: Omit<Review, 'summary' | 'at'>): string {
  const f = weekFacts(s, r.week), did: string[] = []
  if (r.workouts) did.push(`completed ${w(r.workouts, 'workout')}`)
  if (f.swims) did.push(f.swims === 1 ? 'went swimming' : `swam ${w(f.swims, 'time')}`)
  if (f.walkDays) did.push(`walked on ${w(f.walkDays, 'day')}`)
  if (f.rests) did.push(`took ${w(f.rests, 'proper rest day')}`)
  const out: string[] = []
  out.push(did.length ? `You ${did.length > 1 ? did.slice(0, -1).join(', ') + ' and ' + did.at(-1) : did[0]}.` : 'This was a quieter week, and you still made time to look back on it.')
  if (r.energy != null) {
    const lower = f.prevEnergy != null && r.energy < f.prevEnergy
    if (r.energy <= 2) out.push(`Your energy was ${lower ? 'lower than last week' : 'on the low side'}${did.length ? ', but you still made time for yourself' : ', so rest was a sensible choice'}.`)
    else if (r.energy >= 4) out.push('Your energy was good.')
  }
  if ((r.stress ?? 0) >= 4) out.push('Stress was high, which makes everything take more out of you.')
  if (r.sleep != null && r.sleep <= 2) out.push('Sleep was hard to come by.')
  if (r.proud.trim()) out.push(`Hold on to this: “${r.proud.trim().replace(/[.!]+$/, '')}”.`)
  const p = suggest(s, r)
  out.push(p[0].next)
  return out.join(' ')
}
export interface Suggestion { id: string; title: string; text: string; next: string; intensity?: Intensity; express?: ISO }
/** Suggestions only become part of the programme once the user approves them. */
export function suggest(s: State, r: Omit<Review, 'summary' | 'at'>): Suggestion[] {
  const next = addDays(r.week, 7), f = weekFacts(s, r.week), out: Suggestion[] = []
  const p = progress(s.settings.start, next)
  const tired = (r.energy ?? 5) <= 2 || (r.stress ?? 1) >= 4 || (r.sleep ?? 5) <= 2 || (f.soreness ?? 1) >= 4 || f.hurt
  if (tired) {
    out.push({ id: 'gentle', title: 'A gentler week', text: 'Two sets per exercise, and no weight increases.', next: 'Next week, let’s keep the training light: two sets each and familiar weights.', intensity: 'gentle' })
    const day = weekDays(next).filter(d => d >= s.settings.start && isTraining(s, s.settings.schedule[weekDays(next).indexOf(d) + 1] ?? 'rest'))[1]
    if (day) out.push({ id: 'express', title: 'One express session', text: 'Swap the middle workout for 20 minutes.', next: '', express: day })
  } else if (r.workouts >= 2 && (r.energy ?? 3) >= 3 && p.started && (p.cycle > 1 || p.week >= 3)) {
    out.push({ id: 'full', title: 'Full sets next week', text: 'Do every prescribed set, with small increases when offered.', next: 'Next week, you could enjoy the full sets and accept a small increase where it’s offered.', intensity: 'full' })
  } else out.push({ id: 'steady', title: 'Keep it steady', text: 'Same plan, same intensity.', next: 'Next week, let’s keep the same training intensity.', intensity: 'steady' })
  const ap = (r.cravings ?? 0) >= 4 || (r.appetite ?? 0) >= 4
  if (ap) out[0] = { ...out[0], next: out[0].next.replace(/\.$/, '') + ' and focus on having a more satisfying breakfast.' }
  return out
}
export const reviewWeek = (date: ISO) => mondayOf(date)
