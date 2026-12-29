import type { Settings, State } from './types'
import { uid } from './programme'

const homeItems = ['Gym clothes', 'Sports bra', 'Training shoes', 'Swimsuit', 'Swimming goggles', 'Towel', 'Toiletries', 'Water bottle', 'Protein powder', 'Healthy snacks', 'Resistance band']
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-')

// Neutral on purpose: personal details live only on the user's device (see README, "Privacy").
export const defaultSettings = (): Settings => ({
  name: '', birthYear: null, age: null, heightCm: null, startWeight: null, goalWeight: null, target90: null,
  start: '2027-01-04', place: '', zone: 'Indian/Mauritius', gym: { name: '', membership: '', open: '10:00', close: '16:00' },
  time: '14:00', duration: 45, level: '', notes: '', goals: [],
  schedule: { 1: 'sculpt', 2: 'walk', 3: 'swim', 4: 'walk', 5: 'tone', 6: 'joy', 7: 'rest' },
  theme: 'auto', sound: true, vibrate: true, rest: 60, water: 2250, protein: [110, 130],
  hideWeight: false, hideMeasures: false, cycleOn: true, fasting: { on: false, hours: [12, 13, 13] },
  sets: 'auto', focus: 'steady', monthlyPhotos: true,
  reminders: {
    workout: { on: true, time: '13:00' }, review: { on: true, time: '18:00' }, assessment: { on: true, time: '09:30' },
    bag: { on: false, time: '20:00' }, water: { on: false, time: '11:00' }, supplements: { on: false, time: '08:30' },
  },
  quiet: { from: '21:00', to: '08:00' },
})

export const defaultState = (): State => ({
  app: 'bloom', version: 1, rev: 0, ready: false, settings: defaultSettings(), active: null,
  workouts: [], activities: [], days: {}, moves: [], assessments: [], photos: [], cycle: [], reviews: [], weekPlans: {}, journey: {},
  points: [], achievements: {}, garden: { pot: 'clay', theme: 'season', hidden: [] },
  habits: [
    { id: 'protein', name: 'Protein with main meals', on: true, auto: 'protein' }, { id: 'water', name: 'Hydration', on: true, auto: 'water' },
    { id: 'move', name: 'Walking or movement', on: true, auto: 'move' }, { id: 'stretch', name: 'Stretching or relaxation', on: true, auto: 'stretch' },
    { id: 'smoke', name: 'Smoke-free day', on: true, auto: 'smoke' }, { id: 'sleep', name: 'Adequate sleep', on: true, auto: 'sleep' },
    { id: 'plan', name: 'Planned workout or recovery', on: true, auto: 'plan' },
  ],
  homes: ['First home', 'Second home'].map((name, i) => ({ id: 'home' + (i + 1), name, items: homeItems.map(n => ({ id: slug(n), name: n, here: false })) })),
  bagItems: ['Gym clothes', 'Training shoes', 'Sports bra', 'Towel', 'Water bottle', 'Swimsuit and goggles', 'Toiletries', 'Snack or protein'].map(n => ({ id: slug(n), name: n })),
  supplements: ([
    ['Whey protein isolate', 'As needed'], ['Creatine monohydrate', '3–5 g daily, if appropriate'], ['Vitamin D', 'According to medical advice'],
    ['Omega-3', 'If appropriate'], ['Magnesium', 'If appropriate'], ['Psyllium husk', 'If appropriate, with plenty of water'],
  ] as const).map(([name, dose]) => ({ id: uid(), name, dose, on: false })),
  smoke: { quit: null, lapses: [], notes: [], perDay: null, reached: {} },
  templates: [], steps: {}, notified: {}, lastBackup: null,
})

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
/** Fill anything missing from an older save or a hand-made file, keeping the expected type of every field. */
export function merge<T>(base: T, data: unknown): T {
  if (!isObj(base) || !isObj(data)) return base
  const out: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(data)) {
    if (k === '__proto__' || k === 'constructor') continue
    const b = out[k]
    if (Array.isArray(b)) { if (Array.isArray(v)) out[k] = v }
    else if (isObj(b)) { if (isObj(v)) out[k] = Object.keys(b).length ? merge(b, v) : v }
    else if (b === null || b === undefined || typeof b === typeof v) out[k] = v
  }
  return out as T
}
