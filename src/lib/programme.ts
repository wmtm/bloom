import { addDays, diffDays, endOfMonth, mondayOf, monthName, today, weekday, weekDays, type ISO } from './date'
import { exercise } from './exercises'
import type { Intensity, Item, State, Target } from './types'

export interface Block { ex: string; t: Target }
export interface Template { id: string; title: string; focus: string; mins: number; kind: 'training' | 'recovery' | 'free' | 'rest'; line: string; blocks: Block[] }
const s = (ex: string, sets: number, reps: number, x: Partial<Target> = {}): Block => ({ ex, t: { sets, reps, ...x } })
const c = (ex: string, mins: number): Block => ({ ex, t: { sets: 1, mins } })
const h = (ex: string, sets: number, secs: number, x: Partial<Target> = {}): Block => ({ ex, t: { sets, secs, ...x } })

export const TEMPLATES: Record<string, Template> = {
  sculpt: { id: 'sculpt', title: 'Sculpt & Strengthen', focus: 'Glutes, arms and full body', mins: 45, kind: 'training', line: 'A little stronger, a little closer.',
    blocks: [c('treadmill-walk', 5), s('leg-press', 3, 12), s('hip-thrust', 3, 12), s('lat-pulldown', 3, 12), s('chest-press', 2, 12), s('triceps-pushdown', 2, 15), c('incline-walk', 8)] },
  swim: { id: 'swim', title: 'Strength & Swim', focus: 'Back, shoulders, core and pool', mins: 45, kind: 'training', line: 'Strong first, then weightless.',
    blocks: [c('easy-cardio', 4), s('seated-row', 3, 12), s('shoulder-press', 2, 12), s('hip-abductor', 3, 15), s('ab-crunch', 2, 15), { ex: 'swim', t: { sets: 1, mins: 15 } }] },
  tone: { id: 'tone', title: 'Shape & Tone', focus: 'Glutes, arms and core', mins: 45, kind: 'training', line: 'Finish the week feeling proud.',
    blocks: [c('treadmill-walk', 5), s('leg-curl', 3, 12), s('kickback', 2, 12, { perSide: true }), s('chest-press', 2, 12), s('lat-pulldown', 2, 12), s('biceps-curl', 2, 12), h('plank', 2, 20, { secsMax: 40 }), c('walk-jog', 8)] },
  walk: { id: 'walk', title: 'Walk & Unwind', focus: 'Walking and mobility', mins: 28, kind: 'recovery', line: 'Fresh air and loose shoulders.',
    blocks: [c('outdoor-walk', 20), h('hip-flexor', 2, 40), h('hamstring', 1, 45), h('chest-opener', 1, 40), h('child-pose', 1, 60)] },
  joy: { id: 'joy', title: 'Something you enjoy', focus: 'Beach walk, dancing, a swim, or nothing at all', mins: 30, kind: 'free', line: 'Whatever sounds like fun.', blocks: [] },
  rest: { id: 'rest', title: 'Rest & reset', focus: 'Rest and weekly review', mins: 5, kind: 'rest', line: 'A moment to celebrate your week.', blocks: [] },
  express: { id: 'express', title: 'Express session', focus: 'Full body in 20 minutes', mins: 20, kind: 'training', line: 'A short session counts, too.',
    blocks: [c('treadmill-walk', 5), s('leg-press', 2, 12), s('lat-pulldown', 2, 12), s('hip-thrust', 2, 12), h('hamstring', 1, 40), h('chest-opener', 1, 30)] },
  gentle: { id: 'gentle', title: 'Low-energy session', focus: 'Light machines and slow stretching', mins: 22, kind: 'training', line: 'Come as you are.',
    blocks: [c('easy-cardio', 6), s('leg-press', 1, 12), s('seated-row', 1, 12), s('hip-abductor', 1, 15), h('hip-flexor', 2, 30), h('child-pose', 1, 60)] },
  home: { id: 'home', title: 'At-home recovery', focus: 'Mat work, no equipment', mins: 20, kind: 'training', line: 'No bag, no car, no fuss.',
    blocks: [s('glute-bridge', 2, 12), s('dead-bug', 2, 10), s('bird-dog', 2, 10), s('side-leg-raise', 2, 12, { perSide: true }), h('figure-four', 2, 40), h('child-pose', 1, 60)] },
  pool: { id: 'pool', title: 'Swim only', focus: 'Heart, lungs and a clear head', mins: 15, kind: 'training', line: 'Just you and the water.', blocks: [{ ex: 'swim', t: { sets: 1, mins: 15 } }] },
}
export const PLANNABLE = ['sculpt', 'swim', 'tone', 'walk', 'joy', 'rest', 'express', 'gentle', 'home', 'pool']
export const MODES = ['express', 'gentle', 'home', 'pool']

export function template(state: State, id: string): Template {
  if (TEMPLATES[id]) return TEMPLATES[id]
  const cu = state.templates.find(t => t.id === id)
  if (!cu) return { ...TEMPLATES.sculpt, id, title: 'Custom session', blocks: [] }
  const blocks = cu.blocks.map(b => ({ ex: b.ex, t: b.target }))
  return { id, title: cu.title, focus: 'Your own session', mins: Math.max(5, Math.round(estimate(blocks.map((b, i) => makeItem(b, i))) / 60)), kind: 'training', line: 'Made by you, for you.', blocks }
}
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
export { uid }
export const makeItem = (b: Block, i: number): Item => ({ key: `${i}-${uid()}`, ex: b.ex, kind: exercise(b.ex).kind, target: { ...b.t }, sets: [], done: false, skipped: false })

export function buildItems(t: Template, opts: { cap?: number | null; shorten?: boolean }): Item[] {
  return t.blocks.map((b, i) => {
    const it = makeItem(b, i)
    if (it.kind === 'strength' || it.kind === 'hold') {
      if (opts.cap) it.target.sets = Math.min(it.target.sets, opts.cap)
      if (opts.shorten && it.kind === 'strength') it.target.sets = Math.min(it.target.sets, b.ex === 'ab-crunch' ? 1 : 2)
    }
    return it
  })
}
/** Seconds remaining, used for the live estimate. */
export function estimate(items: Item[]): number {
  return items.reduce((sum, it) => {
    if (it.done || it.skipped) return sum
    const { sets, mins, secs, secsMax, perSide } = it.target
    if (mins) return sum + Math.max(0, mins * 60 - (it.cardio?.mins ?? 0) * 60) + (it.kind === 'swim' ? 0 : 30)
    const left = Math.max(0, sets - it.sets.length)
    const work = it.kind === 'strength' ? (perSide ? 70 : 42) : secsMax ?? secs ?? 40
    return sum + left * (work + (it.kind === 'stretch' ? 8 : 55)) + (it.kind === 'strength' ? 75 : 10)
  }, 0)
}

// ── Calendar ────────────────────────────────────────────────────────────────
export interface Prog { started: boolean; day: number; week: number; cycle: number; cw: number; phase: 1 | 2 | 3; interlude: boolean; until: number }
export function progress(start: ISO, date: ISO = today()): Prog {
  const day = diffDays(start, date) + 1
  const week = Math.floor(diffDays(mondayOf(start), mondayOf(date)) / 7) + 1
  return { started: day >= 1, day, until: Math.max(0, 1 - day), ...place(Math.max(1, week)) }
}
export function place(week: number): { week: number; cycle: number; cw: number; phase: 1 | 2 | 3; interlude: boolean } {
  if (week === 13) return { week, cycle: 1, cw: 13, phase: 3, interlude: true }
  const n = week < 13 ? week - 1 : week - 14
  const cw = (n % 12) + 1
  return { week, cycle: week < 13 ? 1 : Math.floor(n / 12) + 2, cw, phase: Math.ceil(cw / 4) as 1 | 2 | 3, interlude: false }
}
export const weekStart = (start: ISO, week: number) => addDays(mondayOf(start), (week - 1) * 7)
export const PHASES = [
  { name: 'Rebuild & Reconnect', line: 'Learn the machines again. Light, curious, unhurried.' },
  { name: 'Strengthen & Sculpt', line: 'Add a little resistance when your body says yes.' },
  { name: 'Refine & Progress', line: 'Longer swims, steadier legs, more trust in yourself.' },
]
/** Name of the month a phase falls in, so labels stay right if the start date changes. */
export const phaseMonth = (start: ISO, week: number) => monthName(addDays(weekStart(start, week), 3))

export interface PlanEntry { template: string; date: ISO; from: ISO; moveId?: string }
export function plannedFor(state: State, date: ISO): PlanEntry[] {
  const { settings: st, moves } = state
  if (date < st.start) return moves.filter(m => m.to === date).map(m => ({ template: m.template, date, from: m.from, moveId: m.id }))
  const out: PlanEntry[] = []
  const base = st.schedule[weekday(date)] ?? 'rest'
  const wp = state.weekPlans[mondayOf(date)]
  if (!moves.some(m => m.from === date)) out.push({ template: wp?.express === date && kindOf(state, base) === 'training' ? 'express' : base, date, from: date })
  for (const m of moves) if (m.to === date) out.unshift({ template: m.template, date, from: m.from, moveId: m.id })
  // A moved workout takes the place of recovery that day, never of another workout.
  const train = out.filter(p => kindOf(state, p.template) === 'training')
  if (train.length) return train
  return out.length ? out.slice(0, 1) : [{ template: 'rest', date, from: date }]
}
export const kindOf = (state: State, id: string) => template(state, id).kind
export const isTraining = (state: State, id: string) => kindOf(state, id) === 'training'
export function doneFor(state: State, p: PlanEntry) {
  return state.workouts.find(w => w.planned === p.from) ?? state.workouts.find(w => w.date === p.date && w.planned === null && isTraining(state, w.template) === isTraining(state, p.template))
}
export function weekSummary(state: State, date: ISO) {
  const days = weekDays(date)
  const planned = days.flatMap(d => plannedFor(state, d)).filter(p => isTraining(state, p.template))
  const done = state.workouts.filter(w => days.includes(w.date) && isTraining(state, w.template))
  return { days, planned, done, goal: Math.max(1, days.filter(d => d >= state.settings.start && isTraining(state, state.settings.schedule[weekday(d)] ?? 'rest')).length) }
}
/** Workouts from the last week that never happened — offered, never scolded. */
export function openWorkouts(state: State, date: ISO): PlanEntry[] {
  const out: PlanEntry[] = []
  for (let i = 1; i <= 5; i++) {
    for (const p of plannedFor(state, addDays(date, -i))) if (isTraining(state, p.template) && !doneFor(state, p)) out.push(p)
  }
  return out
}
export function nextGym(state: State, date: ISO): PlanEntry | null {
  for (let i = 0; i < 21; i++) {
    const p = plannedFor(state, addDays(date, i)).find(x => isTraining(state, x.template) && x.template !== 'home' && !doneFor(state, x))
    if (p) return p
  }
  return null
}

// ── How many sets today? ────────────────────────────────────────────────────
export function setAdvice(state: State, date: ISO): { cap: number | null; why: string; choice: boolean } {
  const p = progress(state.settings.start, date)
  const plan: Intensity | undefined = state.weekPlans[mondayOf(date)]?.intensity
  if (plan === 'gentle') return { cap: 2, why: 'You chose a gentler week: two sets each.', choice: true }
  if (plan === 'full') return { cap: null, why: 'You chose full sets for this week.', choice: true }
  if (state.settings.sets === 'two') return { cap: 2, why: 'Two sets each, as set in your preferences.', choice: true }
  if (state.settings.sets === 'full') return { cap: null, why: 'Full sets, as set in your preferences.', choice: true }
  if (p.cycle === 1 && p.week <= 2) return { cap: 2, why: 'Weeks 1–2: two sets, light to moderate, all about technique.', choice: true }
  if (p.cycle === 1 && p.week <= 4) {
    const c = state.days[date]?.checkin ?? state.days[addDays(date, -1)]?.checkin
    const tired = (c?.soreness ?? 0) >= 4 || (c?.energy ?? 5) <= 2
    return tired ? { cap: 2, why: 'You’ve been sore or low on energy, so two sets is a kind choice.', choice: true } : { cap: null, why: 'Weeks 3–4: full sets, if you’re recovering comfortably.', choice: true }
  }
  return { cap: null, why: p.phase === 3 ? 'Full sets. Progress weight, reps or cardio, one at a time.' : 'Full sets. Add resistance only when it feels right.', choice: true }
}

// ── Swimming ────────────────────────────────────────────────────────────────
export interface SwimStep { label: string; mins: number; hard?: boolean; repeat?: number }
export function swimPlan(p: { phase: number; cycle: number }): { name: string; steps: SwimStep[]; total: number } {
  const plans: { name: string; steps: SwimStep[] }[] = [
    p.cycle > 1
      ? { name: 'Long and steady', steps: [{ label: 'Easy', mins: 1 }, { label: 'Continuous, comfortable', mins: 13, hard: true }, { label: 'Easy', mins: 1 }] }
      : { name: 'Find your rhythm', steps: [{ label: 'Easy', mins: 3 }, { label: 'Continuous, comfortable', mins: 9, hard: true }, { label: 'Easy', mins: 3 }] },
    { name: 'Play with pace', steps: [{ label: 'Easy', mins: 3 }, { label: '1 min moderately fast + 1 min easy', mins: 10, hard: true, repeat: 5 }, { label: 'Easy', mins: 2 }] },
    { name: 'Hold it longer', steps: [{ label: 'Easy', mins: 3 }, { label: '2 min moderately fast + 1 min easy', mins: 9, hard: true, repeat: 3 }, { label: 'Easy', mins: 3 }] },
  ]
  const x = plans[p.phase - 1]
  return { ...x, total: x.steps.reduce((a, b) => a + b.mins, 0) }
}

// ── The journey ─────────────────────────────────────────────────────────────
export interface WeekInfo { theme: string; line: string; challenge: string; bloom: string }
export const WEEKS: WeekInfo[] = [
  { theme: 'Hello again', line: 'Turn up, find your machines, go home happy.', challenge: 'Write down your seat settings after each machine.', bloom: 'frangipani' },
  { theme: 'Finding my rhythm', line: 'The second week is where a habit begins.', challenge: 'Pack your gym bag the evening before, twice.', bloom: 'hibiscus' },
  { theme: 'Good form feels good', line: 'Slow down the lowering half of each rep.', challenge: 'Take one phone-free walk.', bloom: 'jasmine' },
  { theme: 'Roots', line: 'Notice what already feels easier.', challenge: 'Add protein to three breakfasts.', bloom: 'trochetia' },
  { theme: 'A little more', line: 'Try the next small weight, if you like the idea.', challenge: 'Stretch for five minutes before bed, three times.', bloom: 'bougainvillea' },
  { theme: 'Strong arms, soft shoulders', line: 'Strength without tension.', challenge: 'Try a breathing pause on a stressful day.', bloom: 'orchid' },
  { theme: 'Play with pace', line: 'Quick lengths, easy lengths, long breaths.', challenge: 'Visit somewhere beautiful for your walk.', bloom: 'waterlily' },
  { theme: 'Halfway in bloom', line: 'Look back before you look ahead.', challenge: 'Cook or assemble one simple dinner you love.', bloom: 'anthurium' },
  { theme: 'Steady legs', line: 'Build endurance one comfortable minute at a time.', challenge: 'Add three minutes to one walk.', bloom: 'passionflower' },
  { theme: 'Trust yourself', line: 'You know these machines now.', challenge: 'Plan next week around what gives you energy.', bloom: 'ylang' },
  { theme: 'Long and strong', line: 'Smooth, continuous, unhurried.', challenge: 'Swim one longer continuous stretch.', bloom: 'strelitzia' },
  { theme: 'Becoming me again', line: 'Look how many times you showed up.', challenge: 'Write a letter to the you of week one.', bloom: 'flamboyant' },
]
export const INTERLUDE: WeekInfo = { theme: 'Celebrate & choose', line: 'Day 90 is a landmark, not a finish line. Choose what comes next.', challenge: 'Pick one habit you’d love to keep all year.', bloom: 'jacaranda' }
export const weekInfo = (week: number): WeekInfo => { const p = place(week); return p.interlude ? INTERLUDE : WEEKS[p.cw - 1] }

export function assessmentSlots(start: ISO, now: ISO): { id: string; label: string; date: ISO }[] {
  const out = [{ id: 'baseline', label: 'Starting point', date: start }]
  const until = now > addDays(start, 89) ? now : addDays(start, 89)
  for (let i = 0; i < 240; i++) {
    const d = endOfMonth(start, i)
    if (diffDays(start, d) < 14) continue
    // Include the month in progress, so there is always a next page in the journal.
    if (d > endOfMonth(addDays(until, -3), 0)) break
    out.push({ id: d.slice(0, 7), label: `End of ${monthName(d)}${d.slice(0, 4) !== start.slice(0, 4) ? ' ' + d.slice(0, 4) : ''}`, date: d })
  }
  return out
}
