import { useEffect, useState, useSyncExternalStore } from 'react'
import { isoOf, mondayOf, setZone, today, type ISO } from './date'
import { loadState, replaceAll, saveState, wipe, type StoredPhoto } from './db'
import { defaultState, merge } from './defaults'
import { award, BADGES, earned, SMOKE_MILES, stageOf, STAGE_NAMES, total, UNLOCKS } from './garden'
import { isTraining, uid } from './programme'
import type { Activity, DayLog, State } from './types'

let state: State = defaultState()
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
const chan = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('bloom')

export interface Moment { id: string; title: string; text: string; kind: 'badge' | 'unlock' | 'smoke' }
export interface Toast { id: string; text: string; undo?: () => void }
let moments: Moment[] = [], toast: Toast | null = null, saveError = false

export const get = () => state
export const useStore = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => state)
export const useMoments = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => moments)
export const useToast = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => toast)
export const useSaveError = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => saveError)
export const dismissMoment = () => { moments = moments.slice(1); emit() }
export function say(text: string, undo?: () => void) {
  const id = uid()
  toast = { id, text, undo }; emit()
  setTimeout(() => { if (toast?.id === id) { toast = null; emit() } }, undo ? 6000 : 3200)
}

export function update(fn: (s: State) => void) {
  const before = total(state), next = structuredClone(state)
  fn(next)
  next.rev = state.rev + 1
  const fresh: Moment[] = []
  for (const id of earned(next)) if (!next.achievements[id]) {
    next.achievements[id] = today()
    const b = BADGES.find(x => x.id === id)!
    fresh.push({ id, title: b.name, text: b.how, kind: 'badge' })
  }
  const after = total(next)
  if (after > before) {
    if (stageOf(after) > stageOf(before)) fresh.push({ id: 'stage' + stageOf(after), title: STAGE_NAMES[stageOf(after)], text: 'Your plant has grown.', kind: 'unlock' })
    for (const u of UNLOCKS) if (u.at > before && u.at <= after) fresh.push({ id: u.id, title: u.name, text: 'New in your garden.', kind: 'unlock' })
  }
  if (next.smoke.quit) {
    const n = smokeFree(next, today()).days
    for (const [id, d, name] of SMOKE_MILES) if (n >= d && !next.smoke.reached[id]) {
      next.smoke.reached[id] = today()
      if (state.smoke.quit === next.smoke.quit) fresh.push({ id: 'smoke' + id, title: `${name} smoke-free`, text: 'That is yours forever.', kind: 'smoke' })
    }
  }
  setZone(next.settings.zone)
  state = next
  if (fresh.length) moments = [...moments, ...fresh]
  saveState(next).then(() => { if (saveError) { saveError = false; emit() } chan?.postMessage(next.rev) }, () => { saveError = true; emit() })
  emit()
}
/** Merge into one day's log. */
export const day = (date: ISO, fn: (d: DayLog, s: State) => void) => update(s => fn(s.days[date] ??= {}, s))

export async function boot() {
  const saved = await loadState()
  if (saved) state = merge(defaultState(), saved)
  setZone(state.settings.zone)
  chan?.addEventListener('message', async e => {
    if (e.data === 'wiped') return location.reload()
    if (typeof e.data === 'number' && e.data > state.rev) { const s = await loadState(); if (s && s.rev > state.rev) { state = merge(defaultState(), s); setZone(state.settings.zone); emit() } }
  })
  // Ask the browser not to evict our data. Browsers may decline; the backup reminder covers that case.
  navigator.storage?.persist?.().catch(() => { })
  emit()
}
export async function restore(data: unknown, photos: [string, StoredPhoto][] | null) {
  const next = merge(defaultState(), data)
  next.rev = Math.max(next.rev, state.rev) + 1
  next.ready = true
  if (photos) next.photos = next.photos.filter(p => photos.some(([id]) => id === p.id)); else next.photos = state.photos
  await replaceAll(next, photos)
  state = next; moments = []
  setZone(next.settings.zone); emit(); chan?.postMessage(next.rev)
}
export async function eraseAll() { await wipe(); chan?.postMessage('wiped'); state = defaultState(); moments = []; emit() }

// ── Shared derived values ───────────────────────────────────────────────────
export const waterOf = (d?: DayLog) => (d?.water ?? []).reduce((a, w) => a + w.ml, 0)
export const waterTarget = (s: State, d?: DayLog) => s.settings.water + 250 * (d?.extra?.length ?? 0)
export function smokeFree(s: State, now: ISO): { days: number; since: number } {
  if (!s.smoke.quit || s.smoke.quit > now) return { days: 0, since: 0 }
  const since = Math.round((Date.parse(now) - Date.parse(s.smoke.quit)) / 864e5)
  // A lapse takes nothing back: every other day still counts.
  const l = new Set(s.smoke.lapses.map(x => x.date).filter(d => d >= s.smoke.quit! && d < now)).size
  return { days: Math.max(0, since - l), since }
}
export function habitAuto(s: State, date: ISO, auto?: string): boolean {
  const d = s.days[date]
  const w = s.workouts.filter(x => x.date === date)
  switch (auto) {
    case 'protein': return Object.entries(d?.meals ?? {}).filter(([k, m]) => k !== 'snack' && (m?.protein ?? 0) >= 2).length >= 2
    case 'water': return waterOf(d) >= waterTarget(s, d)
    case 'move': return w.length > 0 || s.activities.some(a => a.date === date && a.type !== 'Relaxation')
    case 'stretch': return s.activities.some(a => a.date === date && ['Relaxation', 'Stretching or yoga'].includes(a.type)) || w.some(x => x.items.some(i => i.kind === 'stretch' && i.sets.length))
    case 'sleep': return (d?.checkin?.sleep ?? 0) >= 4
    case 'plan': return !!d?.rested || w.length > 0
    default: return false
  }
}
export const habitDone = (s: State, date: ISO, h: State['habits'][number]) => s.days[date]?.habits?.[h.id] ?? habitAuto(s, date, h.auto)
export function toggleHabit(date: ISO, h: State['habits'][number]) {
  day(date, (d, s) => {
    const next = !habitDone(s, date, h);
    (d.habits ??= {})[h.id] = next
    if (next && h.auto === 'smoke') award(s, date, 'smoke')
    if (next && h.auto === 'stretch') award(s, date, 'relax')
    if (next && h.auto === 'move') award(s, date, 'walk')
  })
}
export function logActivity(a: Omit<Activity, 'id'>) {
  update(s => {
    s.activities.push({ id: uid(), ...a })
    if (['Walk', 'Run', 'Dancing', 'Something else'].includes(a.type)) award(s, a.date, 'walk')
    if (['Relaxation', 'Stretching or yoga'].includes(a.type)) award(s, a.date, 'relax')
  })
}
export const trainedOn = (s: State, date: ISO) => s.workouts.some(w => w.date === date && isTraining(s, w.template))
export const reviewDue = (s: State, date: ISO) => !s.reviews.some(r => r.week === mondayOf(date))

/** Re-render when the calendar day changes or the app returns to the foreground. */
export function useToday(): ISO {
  const [d, set] = useState(today)
  useEffect(() => {
    const f = () => set(isoOf(Date.now()))
    const t = setInterval(f, 30000)
    document.addEventListener('visibilitychange', f)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [])
  return d
}
