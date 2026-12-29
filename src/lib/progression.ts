import type { ISO } from './date'
import { mondayOf } from './date'
import { exercise } from './exercises'
import { progress } from './programme'
import type { Item, State, WorkoutRecord } from './types'

export interface History { record: WorkoutRecord; item: Item }
export function history(state: State, ex: string): History[] {
  return state.workouts.flatMap(record => record.items.filter(i => i.ex === ex && i.sets.length).map(item => ({ record, item }))).sort((a, b) => a.record.startedAt - b.record.startedAt)
}
export const topKg = (it: Item) => it.sets.reduce<number | null>((m, s) => s.kg == null ? m : Math.max(m ?? 0, s.kg), null)
export const stepFor = (state: State, ex: string) => state.steps[ex] ?? exercise(ex).step ?? 2.5
/** On assistance machines a smaller number is harder, so weight rules don't apply. */
const inverted = (ex: string) => ex === 'assisted-pullup'

export interface Advice { kind: 'first' | 'up' | 'hold' | 'down'; last: number | null; kg: number | null; text: string }
export function advise(state: State, ex: string, date: ISO): Advice {
  const last = history(state, ex).at(-1)
  const kg = last ? topKg(last.item) : null
  if (!last || kg == null) return { kind: 'first', last: kg, kg, text: 'Start light. Pick a weight that leaves 3 or more reps in reserve.' }
  const { item } = last, step = stepFor(state, ex)
  if (item.hurt) return { kind: 'down', last: kg, kg: Math.max(0, kg - step), text: 'This hurt last time. Choose another exercise, or go much lighter and stop if it returns.' }
  if (item.sets.some(s => s.rir === 0)) return { kind: 'down', last: kg, kg: Math.max(0, kg - step), text: 'Last time felt like too much. A lighter weight is a smart choice.' }
  if (item.sets.some(s => s.rir === 1)) return { kind: 'hold', last: kg, kg, text: 'That was hard work last time. Stay here and let it get easier.' }
  const target = item.target.reps ?? 12
  const top = item.sets.filter(s => s.kg === kg)
  const complete = item.sets.length >= item.target.sets && item.sets.every(s => (s.reps ?? 0) >= target) && top.length === item.sets.length
  const rated = item.sets.at(-1)!.rir
  const p = progress(state.settings.start, date)
  if (!complete || rated == null) return { kind: 'hold', last: kg, kg, text: complete ? 'Same weight again. Rate your sets and I’ll tell you when you’re ready for more.' : 'Same weight again, aiming for all your reps.' }
  if (inverted(ex)) return { kind: 'hold', last: kg, kg, text: 'That went well. If you like, choose a little less assistance.' }
  if (state.weekPlans[mondayOf(date)]?.intensity === 'gentle') return { kind: 'hold', last: kg, kg, text: 'Gentle week: keep the same weight.' }
  if (p.cycle === 1 && p.week <= 2) return { kind: 'hold', last: kg, kg, text: 'Lovely sets last time. These first two weeks are for technique, so stay here.' }
  return { kind: 'up', last: kg, kg: kg + step, text: `All reps done with some in reserve. Fancy trying ${kg + step} kg?` }
}
export function increases(state: State): Set<string> {
  const best: Record<string, number> = {}, up = new Set<string>()
  for (const w of [...state.workouts].sort((a, b) => a.startedAt - b.startedAt)) for (const i of w.items) {
    const kg = topKg(i)
    if (kg == null || inverted(i.ex)) continue
    if (best[i.ex] != null && kg > best[i.ex]) up.add(i.ex)
    best[i.ex] = Math.max(best[i.ex] ?? 0, kg)
  }
  return up
}
