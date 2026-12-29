import { addDays, mondayOf, type ISO } from './date'
import { isTraining, progress, weekStart } from './programme'
import { increases } from './progression'
import type { State } from './types'

export const DAILY_CAP = 60
export const POINTS: Record<string, { pts: number; label: string }> = {
  workout: { pts: 30, label: 'Moved your body' }, swim: { pts: 20, label: 'Went swimming' }, walk: { pts: 15, label: 'Went for a walk' },
  rest: { pts: 15, label: 'Took a rest day' }, review: { pts: 25, label: 'Weekly reflection' }, bag: { pts: 10, label: 'Gym bag ready' },
  relax: { pts: 10, label: 'Took time to unwind' }, smoke: { pts: 10, label: 'Smoke-free day' },
}
export const total = (s: State) => s.points.reduce((a, p) => a + p.pts, 0)
/** Each activity earns points once a day, up to a daily cap. Points are only ever added. */
export function award(s: State, date: ISO, key: string): number {
  const today = s.points.filter(p => p.date === date)
  if (today.some(p => p.key === key)) return 0
  const pts = Math.min(POINTS[key].pts, DAILY_CAP - today.reduce((a, p) => a + p.pts, 0))
  if (pts <= 0) return 0
  s.points.push({ id: `${date}-${key}`, date, key, label: POINTS[key].label, pts })
  return pts
}

export const STAGES = [0, 30, 90, 180, 300, 460, 660, 900, 1200, 1550, 1950, 2400, 2900, 3400]
export const stageOf = (pts: number) => STAGES.filter(t => pts >= t).length - 1
export const STAGE_NAMES = ['A little seedling', 'First true leaves', 'Finding the light', 'A stronger stem', 'New shoots', 'The first bud', 'First flower', 'Opening up', 'In good company', 'Branching out', 'A generous bloom', 'Garden favourite', 'Nearly wild', 'Blooming beautifully']

export interface Unlock { id: string; at: number; type: 'pot' | 'visitor' | 'accessory' | 'theme'; name: string }
export const UNLOCKS: Unlock[] = [
  { id: 'clay', at: 0, type: 'pot', name: 'Terracotta pot' }, { id: 'season', at: 0, type: 'theme', name: 'With the seasons' },
  { id: 'markers', at: 30, type: 'accessory', name: 'Wooden plant marker' },
  { id: 'sage', at: 90, type: 'pot', name: 'Sage glazed pot' }, { id: 'white', at: 160, type: 'visitor', name: 'White butterfly' },
  { id: 'can', at: 240, type: 'accessory', name: 'Little watering can' }, { id: 'lagoon', at: 380, type: 'theme', name: 'Lagoon at dawn' },
  { id: 'lilac', at: 560, type: 'pot', name: 'Lavender pot' }, { id: 'peach', at: 700, type: 'visitor', name: 'Peach butterfly' },
  { id: 'lantern', at: 860, type: 'accessory', name: 'Garden lantern' }, { id: 'flame', at: 1040, type: 'theme', name: 'Flamboyant season' },
  { id: 'basalt', at: 1240, type: 'pot', name: 'Basalt stone pot' }, { id: 'bath', at: 1460, type: 'accessory', name: 'Bird bath' },
  { id: 'violet', at: 1700, type: 'visitor', name: 'Lavender butterfly' }, { id: 'evening', at: 2000, type: 'theme', name: 'Evening garden' },
  { id: 'gold', at: 2350, type: 'pot', name: 'Gold-rimmed porcelain' }, { id: 'lights', at: 2750, type: 'accessory', name: 'String of lights' },
  { id: 'pigeon', at: 3200, type: 'visitor', name: 'A pink pigeon' },
]

export interface Badge { id: string; name: string; how: string; big?: boolean }
export const BADGES: Badge[] = [
  { id: 'first', name: 'First workout', how: 'Complete any session.', big: true },
  { id: 'fullweek', name: 'First full training week', how: 'Three sessions in one week.', big: true },
  { id: 'ten', name: 'Ten sessions', how: 'Complete ten sessions, any kind.', big: true },
  { id: 'swim15', name: 'Fifteen minutes, non-stop', how: 'Swim continuously for 15 minutes.', big: true },
  { id: 'increase', name: 'First increase', how: 'Lift a little more than before on any machine.', big: true },
  { id: 'four', name: 'Four consistent weeks', how: 'Two or more sessions in four different weeks.', big: true },
  { id: 'twelve', name: 'Twelve weeks of showing up', how: 'At least one session in twelve different weeks.', big: true },
  { id: 'return', name: 'Back after a hard week', how: 'Train again after a quiet or difficult week.', big: true },
  { id: 'comeback', name: 'The Comeback Queen', how: 'You came back, and then came back twice more: three sessions.' },
  { id: 'glutes', name: 'Glute Awakening', how: 'Twenty sets of glute work.' },
  { id: 'mermaid', name: 'Pool Mermaid', how: 'Four swims.' },
  { id: 'whisperer', name: 'Machine Whisperer', how: 'Use eight different machines.' },
  { id: 'sunday', name: 'The Sunday Reset', how: 'Finish your first weekly review.' },
  { id: 'stronger', name: 'Stronger Than Last Week', how: 'Increase resistance on three exercises.' },
  { id: 'steps', name: 'Little Steps, Big Things', how: 'Ten walks.' },
  { id: 'unstoppable', name: 'Unstoppable-ish', how: 'Twenty sessions.' },
  { id: 'rest', name: 'Rest Is Productive', how: 'Honour four rest days.' },
  { id: 'blooming', name: 'Blooming Beautifully', how: 'Grow your plant’s first flower.' },
]

export function sessionsByWeek(s: State): Record<ISO, number> {
  const out: Record<ISO, number> = {}
  for (const w of s.workouts) if (isTraining(s, w.template)) out[mondayOf(w.date)] = (out[mondayOf(w.date)] ?? 0) + 1
  return out
}
export const swims = (s: State) => [
  ...s.workouts.flatMap(w => w.items.filter(i => i.swim).map(i => ({ date: w.date, ...i.swim! }))),
].sort((a, b) => a.date.localeCompare(b.date))
export const WALKS = ['outdoor-walk', 'treadmill-walk', 'incline-walk', 'walk-jog']
export const walks = (s: State) => [
  ...s.activities.filter(a => a.type === 'Walk').map(a => ({ date: a.date, mins: a.mins, km: a.km })),
  ...s.workouts.filter(w => w.template === 'walk').flatMap(w => w.items.filter(i => i.cardio && i.ex !== 'bike' && i.ex !== 'elliptical').map(i => ({ date: w.date, mins: i.cardio!.mins, km: i.cardio!.km }))),
]
const GLUTES = ['hip-thrust', 'kickback', 'cable-kickback', 'glute-bridge', 'pull-through', 'hip-abductor']

export function earned(s: State): string[] {
  const tr = s.workouts.filter(w => isTraining(s, w.template))
  const weeks = sessionsByWeek(s), n = tr.length, up = increases(s), sw = swims(s)
  const sets = tr.flatMap(w => w.items)
  const machines = new Set(sets.filter(i => i.sets.length && !['plank', 'dead-bug', 'glute-bridge', 'bird-dog', 'squat', 'side-leg-raise', 'incline-pushup', 'band-walk'].includes(i.ex) && i.kind === 'strength').map(i => i.ex))
  const now = progress(s.settings.start)
  const came = Object.keys(weeks).some(w => {
    if (w <= mondayOf(s.settings.start) || !now.started) return false
    const prev = addDays(w, -7), r = s.reviews.find(x => x.week === prev)
    return !weeks[prev] || (r != null && ((r.energy ?? 5) <= 2 || (r.stress ?? 1) >= 4))
  })
  const t: Record<string, boolean> = {
    first: n >= 1, fullweek: Object.values(weeks).some(x => x >= 3), ten: n >= 10, swim15: sw.some(x => (x.continuous ?? 0) >= 15),
    increase: up.size >= 1, four: Object.values(weeks).filter(x => x >= 2).length >= 4, twelve: Object.keys(weeks).length >= 12, return: came,
    comeback: n >= 3, glutes: sets.filter(i => GLUTES.includes(i.ex)).reduce((a, i) => a + i.sets.length, 0) >= 20, mermaid: sw.length >= 4,
    whisperer: machines.size >= 8, sunday: s.reviews.length >= 1, stronger: up.size >= 3, steps: walks(s).length >= 10, unstoppable: n >= 20,
    rest: Object.values(s.days).filter(d => d.rested).length >= 4, blooming: stageOf(total(s)) >= 6,
  }
  return BADGES.map(b => b.id).filter(id => t[id])
}

/** A week's flower opens with any one session, or with a short reflection written at any time. */
export function weekBloom(s: State, week: number): 'asleep' | 'open' | 'full' {
  const n = sessionsByWeek(s)[weekStart(s.settings.start, week)] ?? 0
  if (n >= 3) return 'full'
  return n >= 1 || (s.journey[week]?.note ?? '').trim().length > 2 || s.reviews.some(r => r.week === weekStart(s.settings.start, week)) ? 'open' : 'asleep'
}

// ── Smoke-free ──────────────────────────────────────────────────────────────
export const SMOKE_MILES: [string, number, string][] = [['1d', 1, 'One day'], ['3d', 3, 'Three days'], ['1w', 7, 'One week'], ['2w', 14, 'Two weeks'], ['1m', 30, 'One month'], ['2m', 60, 'Two months'], ['3m', 90, 'Three months'], ['6m', 182, 'Six months'], ['1y', 365, 'One year'], ['2y', 730, 'Two years']]
