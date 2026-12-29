import { photoIds, type StoredPhoto } from './db'
import { exercise } from './exercises'
import { template } from './programme'
import * as photos from './photos'
import type { State } from './types'

export async function share(name: string, body: BlobPart, type: string): Promise<boolean> {
  const file = new File([body], name, { type })
  // On iPhone the share sheet is the dependable way to save a file from a Home Screen app.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch (e) { if ((e as Error).name === 'AbortError') return false }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a')
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  return true
}
const cell = (v: unknown) => {
  let t = v == null ? '' : String(v)
  if (typeof v === 'string' && /^[=+\-@\t]/.test(t)) t = "'" + t
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
const csv = (rows: unknown[][]) => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'
export function workoutsCSV(s: State) {
  const rows: unknown[][] = [['Date', 'Session', 'Session minutes', 'Exercise', 'Set', 'Resistance kg', 'Reps', 'Seconds', 'Reps in reserve', 'Minutes', 'Speed km/h', 'Incline %', 'Distance km', 'Laps', 'Pool length m', 'Stroke', 'Effort (1-10)', 'Longest continuous min', 'Note']]
  const rir = { 0: '0', 1: '1', 3: '2-3', 4: '4+' }
  for (const w of [...s.workouts].sort((a, b) => a.startedAt - b.startedAt)) {
    const head = [w.date, w.title || template(s, w.template).title, w.mins]
    let any = false
    for (const i of w.items) {
      const n = exercise(i.ex).name
      i.sets.forEach((x, k) => { any = true; rows.push([...head, n, k + 1, x.kg, x.reps, x.secs, x.rir == null ? '' : rir[x.rir], '', '', '', '', '', '', '', '', '', w.note]) })
      if (i.cardio) { any = true; rows.push([...head, n, '', '', '', '', '', i.cardio.mins, i.cardio.speed, i.cardio.incline, i.cardio.km, '', '', '', '', '', w.note]) }
      if (i.swim) { any = true; rows.push([...head, n, '', '', '', '', '', i.swim.mins, '', '', i.swim.km, i.swim.laps, i.swim.pool, i.swim.stroke, i.swim.effort, i.swim.continuous, w.note]) }
    }
    if (!any) rows.push([...head, ...Array(15).fill(''), w.note])
  }
  for (const a of [...s.activities].sort((x, y) => x.date.localeCompare(y.date))) rows.push([a.date, a.type, a.mins, a.type, '', '', '', '', '', a.mins, '', '', a.km, '', '', '', '', '', a.note])
  return csv(rows)
}
export const measuresCSV = (s: State) => csv([['Date', 'Entry', 'Weight kg', 'Waist cm', 'Stomach at navel cm', 'Hips cm', 'Upper arm cm', 'Upper thigh cm', 'Energy (1-5)', 'Clothing fit (1-5)', 'Reflection'],
  ...[...s.assessments].sort((a, b) => a.date.localeCompare(b.date)).map(a => [a.date, a.label, a.weight, a.waist, a.stomach, a.hip, a.arm, a.thigh, a.energy, a.clothes, a.note])])

const b64 = (b: ArrayBuffer) => { const u = new Uint8Array(b); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t) }
const un64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer as ArrayBuffer
export async function backup(s: State, withPhotos: boolean): Promise<string> {
  const out: Record<string, { type: string; data: string }> = {}
  if (withPhotos) for (const id of await photoIds()) { const p = await photos.read(String(id)); if (p) out[String(id)] = { type: p.type, data: b64(p.data) } }
  return JSON.stringify({ ...s, exportedAt: new Date().toISOString(), photoData: withPhotos ? out : undefined })
}
export function parseBackup(text: string): { kind: 'backup' | 'profile'; data: Record<string, unknown>; photos: [string, StoredPhoto][] | null } {
  let j: Record<string, unknown>
  try { j = JSON.parse(text) } catch { throw new Error('This file isn’t readable. Choose a .json file exported from Bloom.') }
  if (j?.app === 'bloom-profile' && j.settings && typeof j.settings === 'object') return { kind: 'profile', data: j, photos: null }
  if (j?.app !== 'bloom' || !j.settings || !Array.isArray(j.workouts)) throw new Error('This doesn’t look like a Bloom backup, so nothing was changed.')
  if (Number(j.version) > 1) throw new Error('This backup comes from a newer version of Bloom. Update the app first.')
  const { photoData, exportedAt: _e, ...data } = j
  let ph: [string, StoredPhoto][] | null = null
  if (photoData && typeof photoData === 'object') ph = Object.entries(photoData as Record<string, { type: string; data: string }>).filter(([, p]) => p && /^image\/(jpeg|png|webp)$/.test(p.type)).map(([id, p]) => [id, { type: p.type, data: un64(p.data) }])
  return { kind: 'backup', data, photos: ph }
}
