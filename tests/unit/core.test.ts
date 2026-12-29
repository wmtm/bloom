import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, diffDays, isISO, isoOf, mondayOf, setZone, weekday, zonedMs } from '../../src/lib/date'
import { defaultState, merge } from '../../src/lib/defaults'
import { exercise, EXERCISES, alternatives } from '../../src/lib/exercises'
import { award, DAILY_CAP, earned, POINTS, total, weekBloom } from '../../src/lib/garden'
import { assessmentSlots, buildItems, doneFor, estimate, place, plannedFor, progress, setAdvice, swimPlan, TEMPLATES, weekSummary, WEEKS } from '../../src/lib/programme'
import { advise } from '../../src/lib/progression'
import { calendar, isQuiet } from '../../src/lib/reminders'
import { suggest, summarise } from '../../src/lib/review'
import { measuresCSV, parseBackup, workoutsCSV } from '../../src/lib/files'
import { smokeFree } from '../../src/lib/store'
import type { Rir, State, WorkoutRecord } from '../../src/lib/types'

let s: State
beforeEach(() => { s = defaultState(); setZone('Indian/Mauritius') })
const session = (date: string, x: { ex?: string; kg?: number; reps?: number; sets?: number; rir?: Rir | null; template?: string; planned?: string | null } = {}): WorkoutRecord => ({
  id: date + (x.template ?? ''), template: x.template ?? 'sculpt', title: 'S', date, planned: x.planned ?? null, startedAt: Date.parse(date + 'T10:00:00Z'), mins: 40, early: false, feel: null, note: '',
  items: [{ key: 'a', ex: x.ex ?? 'leg-press', kind: 'strength', target: { sets: 2, reps: 12 }, done: true, skipped: false, sets: Array.from({ length: x.sets ?? 2 }, () => ({ kg: x.kg ?? 40, reps: x.reps ?? 12, secs: null, rir: x.rir === undefined ? 3 : x.rir, at: 0 })) }],
})

describe('dates in Mauritius', () => {
  it('uses the local day either side of midnight', () => { expect(isoOf(Date.parse('2027-01-04T19:59:00Z'))).toBe('2027-01-04'); expect(isoOf(Date.parse('2027-01-04T20:01:00Z'))).toBe('2027-01-05') })
  it('does calendar maths', () => { expect(weekday('2027-01-04')).toBe(1); expect(mondayOf('2027-01-10')).toBe('2027-01-04'); expect(addDays('2027-02-28', 1)).toBe('2027-03-01'); expect(diffDays('2027-01-04', '2027-04-03')).toBe(89); expect(isISO('2027-02-30')).toBe(false) })
  it('converts wall-clock times', () => expect(new Date(zonedMs('2027-01-04', '14:00')).toISOString()).toBe('2027-01-04T10:00:00.000Z'))
})
describe('programme', () => {
  it('lines phases up with January, February and March', () => {
    expect(progress('2027-01-04', '2027-01-03').started).toBe(false)
    expect(progress('2027-01-04', '2027-01-04')).toMatchObject({ day: 1, week: 1, phase: 1 })
    expect(progress('2027-01-04', '2027-02-01')).toMatchObject({ week: 5, phase: 2 }); expect(progress('2027-01-04', '2027-03-01')).toMatchObject({ week: 9, phase: 3 })
    expect(progress('2027-01-04', '2027-04-03')).toMatchObject({ day: 90, interlude: true }); expect(place(14)).toMatchObject({ cycle: 2, cw: 1, phase: 1 }); expect(place(26)).toMatchObject({ cycle: 3, cw: 1 })
    expect(WEEKS).toHaveLength(12)
  })
  it('matches the prescribed Monday, Wednesday and Friday', () => {
    const f = (id: string) => TEMPLATES[id].blocks.map(b => `${b.ex} ${b.t.mins ? b.t.mins + 'm' : `${b.t.sets}x${b.t.reps ?? `${b.t.secs}-${b.t.secsMax}s`}`}`)
    expect(f('sculpt')).toEqual(['treadmill-walk 5m', 'leg-press 3x12', 'hip-thrust 3x12', 'lat-pulldown 3x12', 'chest-press 2x12', 'triceps-pushdown 2x15', 'incline-walk 8m'])
    expect(f('swim')).toEqual(['easy-cardio 4m', 'seated-row 3x12', 'shoulder-press 2x12', 'hip-abductor 3x15', 'ab-crunch 2x15', 'swim 15m'])
    expect(f('tone')).toEqual(['treadmill-walk 5m', 'leg-curl 3x12', 'kickback 2x12', 'chest-press 2x12', 'lat-pulldown 2x12', 'biceps-curl 2x12', 'plank 2x20-40s', 'walk-jog 8m'])
    for (const id of ['sculpt', 'swim', 'tone']) expect(estimate(buildItems(TEMPLATES[id], {})) / 60).toBeLessThanOrEqual(47)
  })
  it('caps sets in weeks 1–2, then opens up, unless sore', () => {
    expect(setAdvice(s, '2027-01-08').cap).toBe(2); expect(setAdvice(s, '2027-01-18').cap).toBeNull()
    s.days['2027-01-18'] = { checkin: { soreness: 5 } }; expect(setAdvice(s, '2027-01-18').cap).toBe(2)
  })
  it('swim plans add up', () => { for (const phase of [1, 2, 3]) expect(swimPlan({ phase, cycle: 1 }).total).toBe(15) })
  it('moves a workout without losing or duplicating it', () => {
    s.moves.push({ id: 'm', template: 'sculpt', from: '2027-01-04', to: '2027-01-05' })
    expect(plannedFor(s, '2027-01-04')[0].template).toBe('rest'); expect(plannedFor(s, '2027-01-05').map(p => p.template)).toEqual(['sculpt'])
    s.workouts.push(session('2027-01-05', { planned: '2027-01-04' })); expect(doneFor(s, plannedFor(s, '2027-01-05')[0])).toBeTruthy(); expect(weekSummary(s, '2027-01-05')).toMatchObject({ goal: 3 }); expect(weekSummary(s, '2027-01-05').done).toHaveLength(1)
  })
  it('two workouts on one day are matched separately', () => {
    s.moves.push({ id: 'm', template: 'sculpt', from: '2027-01-04', to: '2027-01-06' }); s.workouts.push(session('2027-01-06', { planned: '2027-01-04' }))
    const [a, b] = plannedFor(s, '2027-01-06'); expect(doneFor(s, a)).toBeTruthy(); expect(doneFor(s, b)).toBeFalsy()
  })
  it('creates monthly pages and keeps adding more', () => {
    expect(assessmentSlots('2027-01-04', '2027-01-04').map(x => x.label)).toEqual(['Starting point', 'End of January', 'End of February', 'End of March']); expect(assessmentSlots('2027-01-04', '2027-06-10').at(-1)!.label).toBe('End of June')
  })
})
describe('progression', () => {
  it('has a guide and valid alternatives for every exercise', () => { for (const e of EXERCISES) { expect(e.setup.length && e.how.length && e.avoid.length).toBeTruthy(); expect(alternatives(e.id)).toHaveLength(e.alts.length); expect(e.alts.length).toBeGreaterThan(0) } })
  it('offers the smallest step only when reps are done with 2–3 left', () => { s.workouts = [session('2027-01-11')]; expect(advise(s, 'leg-press', '2027-01-25')).toMatchObject({ kind: 'up', kg: 45, last: 40 }) })
  it('holds during technique weeks, gentle weeks, short reps and unrated sets', () => {
    s.workouts = [session('2027-01-04')]; expect(advise(s, 'leg-press', '2027-01-11').kind).toBe('hold'); s.weekPlans['2027-01-25'] = { intensity: 'gentle' }; expect(advise(s, 'leg-press', '2027-01-25').kind).toBe('hold')
    s.workouts = [session('2027-01-11', { reps: 10 })]; expect(advise(s, 'leg-press', '2027-02-01').kind).toBe('hold'); s.workouts = [session('2027-01-11', { rir: null })]; expect(advise(s, 'leg-press', '2027-02-01').kind).toBe('hold'); s.workouts = [session('2027-01-11', { sets: 1 })]; expect(advise(s, 'leg-press', '2027-02-01').kind).toBe('hold')
  })
  it('backs off after too much, or after pain', () => { s.workouts = [session('2027-01-11', { rir: 0 })]; expect(advise(s, 'leg-press', '2027-02-01')).toMatchObject({ kind: 'down', kg: 35 }); s.workouts = [session('2027-01-11')]; s.workouts[0].items[0].hurt = true; expect(advise(s, 'leg-press', '2027-02-01').kind).toBe('down') })
})
describe('garden', () => {
  it('counts each activity once a day and stops at the cap', () => { expect(award(s, '2027-01-04', 'workout')).toBe(30); expect(award(s, '2027-01-04', 'workout')).toBe(0); for (const k of Object.keys(POINTS)) award(s, '2027-01-04', k); expect(total(s)).toBe(DAILY_CAP) })
  it('never rewards eating less, fasting or weight loss', () => expect(Object.keys(POINTS).sort()).toEqual(['bag', 'relax', 'rest', 'review', 'smoke', 'swim', 'walk', 'workout']))
  it('opens a flower for one session, or a later reflection', () => { expect(weekBloom(s, 1)).toBe('asleep'); s.journey[1] = { note: 'Tired, but here.' }; expect(weekBloom(s, 1)).toBe('open'); s.workouts = ['04', '06', '08'].map(d => session('2027-01-' + d)); expect(weekBloom(s, 1)).toBe('full'); expect(earned(s)).toEqual(expect.arrayContaining(['first', 'fullweek', 'comeback'])) })
  it('keeps smoke-free days after a lapse', () => { s.smoke.quit = '2026-12-01'; s.smoke.lapses = [{ id: 'a', date: '2026-12-10' }]; expect(smokeFree(s, '2026-12-31').days).toBe(29) })
})
describe('review', () => {
  const base = { week: '2027-01-04', workouts: 2, energy: 2, appetite: 4, cravings: 2, stress: 3, sleep: 3, well: '', hard: '', proud: 'going back', easier: '' }
  it('describes only what was logged', () => { s.workouts = [session('2027-01-04'), session('2027-01-06')]; const t = summarise(s, base); expect(t).toContain('completed two workouts'); expect(t).not.toContain('swam'); expect(t).toContain('satisfying breakfast'); expect(suggest(s, base)[0].intensity).toBe('gentle') })
})
describe('reminders and files', () => {
  it('handles quiet hours over midnight', () => { expect(isQuiet(s, '23:00')).toBe(true); expect(isQuiet(s, '07:59')).toBe(true); expect(isQuiet(s, '08:00')).toBe(false) })
  it('writes a valid calendar', () => { const c = calendar(s, '2027-01-04', 7); expect(c.match(/UID:workout-/g)).toHaveLength(3); expect(c).toContain('DTSTART:20270104T100000Z'); expect(c).toContain('TRIGGER:-PT60M'); expect(c.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true) })
  it('round-trips and rejects foreign files', () => { s.workouts = [session('2027-01-04')]; expect(merge(defaultState(), parseBackup(JSON.stringify(s)).data)).toEqual(s); expect(() => parseBackup('{"a":1}')).toThrow(); expect(() => parseBackup('nope')).toThrow() })
  it('exports safe CSV', () => { s.workouts = [session('2027-01-04')]; s.workouts[0].note = '=HYPERLINK("x")'; expect(workoutsCSV(s)).toContain(`"'=HYPERLINK(""x"")"`); expect(measuresCSV(s).trim().split('\r\n')).toHaveLength(1); expect(exercise('leg-press').name).toBe('Leg press') })
})
