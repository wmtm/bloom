import { today, type ISO } from './date'
import { exercise } from './exercises'
import { award, swims } from './garden'
import { buildItems, isTraining, makeItem, template, uid } from './programme'
import { get, update } from './store'
import type { Active, Item, Rir, State, WorkoutRecord } from './types'

const IDLE = 20 * 60e3
export function start(id: string, planned: ISO | null, opts: { cap?: number | null; shorten?: boolean } = {}) {
  update(s => {
    const t = template(s, id), now = Date.now()
    s.active = { id: uid(), template: id, title: t.title, date: today(), planned, startedAt: now, pausedAt: null, pausedMs: 0, seenAt: now, items: buildItems(t, opts), idx: 0, rest: null }
  })
}
const act = (fn: (a: Active, s: State) => void) => update(s => { if (s.active) { s.active.seenAt = Date.now(); fn(s.active, s) } })
export const elapsed = (a: Active, now = Date.now()) => Math.max(0, ((a.pausedAt ?? now) - a.startedAt - a.pausedMs) / 1000)
/** Time spent away from a closed app shouldn't count as exercise. */
export function settle() {
  const a = get().active
  if (a && !a.pausedAt && Date.now() - a.seenAt > IDLE) act(x => { x.pausedMs += Date.now() - a.seenAt - 60e3; x.rest = null })
}
export const heartbeat = () => act(() => { })
export const pause = () => act(a => {
  if (a.pausedAt) { a.pausedMs += Date.now() - a.pausedAt; a.pausedAt = null; return }
  a.pausedAt = Date.now(); a.rest = null
  const t = a.items[a.idx]?.timer
  if (t?.startedAt) { t.banked += (Date.now() - t.startedAt) / 1000; t.startedAt = null }
})
const wake = (a: Active) => { if (a.pausedAt) { a.pausedMs += Date.now() - a.pausedAt; a.pausedAt = null } }
export const goTo = (i: number) => act(a => { a.idx = Math.max(0, Math.min(a.items.length - 1, i)); a.rest = null })

export function completeSet(key: string, v: { kg?: number | null; reps?: number | null; secs?: number | null }) {
  act((a, s) => {
    const it = a.items.find(i => i.key === key)!
    wake(a)
    it.sets.push({ kg: v.kg ?? null, reps: v.reps ?? null, secs: v.secs ?? null, rir: null, at: Date.now() })
    it.skipped = false; it.timer = undefined
    it.done = it.sets.length >= it.target.sets
    const last = it.done && a.items.every(i => i.done || i.skipped)
    if (it.kind !== 'stretch' && !last) a.rest = { endsAt: Date.now() + s.settings.rest * 1000, total: s.settings.rest, item: key }
    else if (it.done) advance(a)
  })
}
function advance(a: Active) { const n = a.items.findIndex((i, k) => k > a.idx && !i.done && !i.skipped); if (n >= 0) a.idx = n }
export const rate = (key: string, n: number, rir: Rir) => act(a => { const x = a.items.find(i => i.key === key)?.sets[n]; if (x) x.rir = rir })
export const editSet = (key: string, n: number, v: { kg: number | null; reps: number | null; secs: number | null }) => act(a => { Object.assign(a.items.find(i => i.key === key)!.sets[n], v) })
export const removeSet = (key: string, n: number) => act(a => { const it = a.items.find(i => i.key === key)!; it.sets.splice(n, 1); it.done = it.sets.length >= it.target.sets })
export const setDraft = (key: string, d: Item['draft']) => act(a => { const it = a.items.find(i => i.key === key); if (it) it.draft = d })
export const addSet = (key: string) => act(a => { const it = a.items.find(i => i.key === key)!; it.target.sets++; it.done = false; it.skipped = false })
export function setRest(total: number) { update(s => { s.settings.rest = total; const r = s.active?.rest; if (r) { const began = r.endsAt - r.total * 1000; r.total = total; r.endsAt = began + total * 1000 } }) }
export const extendRest = (sec: number) => act(a => { if (a.rest) { a.rest.endsAt = Math.max(a.rest.endsAt, Date.now()) + sec * 1000; a.rest.total += sec } })
export const endRest = () => act(a => { const it = a.items.find(i => i.key === a.rest?.item); a.rest = null; if (it?.done && a.items[a.idx]?.key === it.key) advance(a) })
export const skip = (key: string) => act(a => { const it = a.items.find(i => i.key === key)!; it.skipped = true; it.done = false; a.rest = null; advance(a) })
export const unskip = (key: string) => act(a => { const it = a.items.find(i => i.key === key)!; it.skipped = false; it.done = it.sets.length >= it.target.sets })
export const flagHurt = (key: string) => act(a => { const it = a.items.find(i => i.key === key)!; it.hurt = true; it.skipped = true; it.done = false; a.rest = null; advance(a) })
export const toggleTimer = (key: string) => act(a => {
  const it = a.items.find(i => i.key === key)!
  wake(a)
  const t = it.timer ??= { startedAt: null, banked: 0 }
  if (t.startedAt) { t.banked += (Date.now() - t.startedAt) / 1000; t.startedAt = null } else t.startedAt = Date.now()
})
export const timerSecs = (it: Item, now = Date.now()) => it.timer ? it.timer.banked + (it.timer.startedAt ? (now - it.timer.startedAt) / 1000 : 0) : 0
export const logCardio = (key: string, c: Item['cardio']) => act(a => { const it = a.items.find(i => i.key === key)!; it.cardio = c; it.done = true; it.skipped = false; it.timer = undefined; advance(a) })
export const logSwim = (key: string, sw: Item['swim']) => act(a => { const it = a.items.find(i => i.key === key)!; it.swim = sw; it.done = true; it.skipped = false; it.timer = undefined; advance(a) })

export function substitute(key: string, ex: string) {
  act(a => {
    const i = a.items.findIndex(x => x.key === key), it = a.items[i], kind = exercise(ex).kind
    const target = kind === it.kind ? { ...it.target } : kind === 'cardio' || kind === 'swim' ? { sets: 1, mins: it.target.mins ?? 8 } : kind === 'strength' ? { sets: it.target.mins ? 2 : it.target.sets, reps: it.target.reps ?? 10 } : { sets: it.target.mins ? 1 : it.target.sets, secs: it.target.secs ?? 30 }
    target.perSide = exercise(ex).perSide
    if (it.sets.length) {
      // Keep the sets already done; carry on with the new exercise for the rest.
      target.sets = Math.max(1, target.sets - it.sets.length)
      it.target.sets = it.sets.length; it.done = true
      a.items.splice(i + 1, 0, { ...makeItem({ ex, t: target }, i), sub: it.ex }); a.idx = i + 1
    } else a.items[i] = { ...makeItem({ ex, t: target }, i), sub: it.sub ?? it.ex }
    a.rest = null
  })
}
export const addExercise = (ex: string) => act(a => {
  const k = exercise(ex)
  a.items.splice(a.idx + 1, 0, makeItem({ ex, t: k.kind === 'cardio' ? { sets: 1, mins: 8 } : k.kind === 'swim' ? { sets: 1, mins: 15 } : k.kind === 'strength' ? { sets: 2, reps: 12, perSide: k.perSide } : { sets: 1, secs: 30, perSide: k.perSide } }, a.items.length)); a.idx++
})

export const anythingLogged = (a: Active) => a.items.some(i => i.sets.length || i.cardio || i.swim)
export function finish(feel: number | null, note: string): WorkoutRecord | null {
  let rec: WorkoutRecord | null = null
  update(s => {
    const a = s.active
    if (!a) return
    const items = a.items.filter(i => i.sets.length || i.cardio || i.swim || i.hurt || i.skipped).map(({ draft: _d, timer: _t, ...i }) => i)
    rec = { id: a.id, template: a.template, title: a.title, date: a.date, planned: a.planned, startedAt: a.startedAt, mins: Math.max(1, Math.round(elapsed(a) / 60)), items, early: a.items.some(i => !i.done), feel, note }
    record(s, rec)
    s.active = null
  })
  return rec
}
/** Any session earns full credit, short or long. */
export function record(s: State, r: WorkoutRecord) {
  s.workouts.push(r)
  if (isTraining(s, r.template)) award(s, r.date, 'workout')
  else if (r.items.some(i => i.cardio)) award(s, r.date, 'walk')
  if (r.items.some(i => i.kind === 'stretch' && i.sets.length)) award(s, r.date, 'relax')
  if (r.items.some(i => i.swim)) award(s, r.date, 'swim')
}
export function discard() { update(s => { s.active = null }) }
export { swims }
