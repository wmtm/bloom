import type { ISO } from './date'
export type Kind = 'strength' | 'hold' | 'cardio' | 'swim' | 'stretch'
export interface SetLog { kg: number | null; reps: number | null; secs: number | null; rir: Rir | null; at: number }
/** 4 = easy, 3 = just right (2–3 left), 1 = hard, 0 = too much */
export type Rir = 0 | 1 | 3 | 4
export interface Target { sets: number; reps?: number; repsMax?: number; secs?: number; secsMax?: number; mins?: number; perSide?: boolean }
export interface CardioLog { mins: number; speed: number | null; incline: number | null; km: number | null }
export interface SwimLog {
  mins: number; laps: number | null; pool: number | null; km: number | null
  stroke: string; effort: number | null; continuous: number | null
}
export interface Item {
  key: string; ex: string; kind: Kind; target: Target; sets: SetLog[]; done: boolean; skipped: boolean
  sub?: string; hurt?: boolean; cardio?: CardioLog; swim?: SwimLog
  timer?: { startedAt: number | null; banked: number }
  draft?: { kg: number | null; reps: number | null }
}
export interface Active {
  id: string; template: string; title: string; date: ISO; planned: ISO | null; startedAt: number
  pausedAt: number | null; pausedMs: number; seenAt: number; items: Item[]; idx: number
  rest: { endsAt: number; total: number; item: string } | null
}
export interface WorkoutRecord {
  id: string; template: string; title: string; date: ISO; planned: ISO | null; startedAt: number
  mins: number; items: Item[]; early: boolean; feel: number | null; note: string
}
export interface Activity { id: string; date: ISO; type: string; mins: number; km: number | null; note: string }
export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export interface Meal { items: string[]; note: string; protein: 0 | 1 | 2 | 3 | null; satisfied: 'yes' | 'nearly' | 'no' | null; photo: string | null }
export interface DayLog {
  checkin?: Record<string, number>; habits?: Record<string, boolean>; water?: { id: string; ml: number; at: number }[]
  extra?: string[]; meals?: Partial<Record<Slot, Meal>>; supplements?: string[]; bag?: string[]; rested?: boolean
  fast?: { from: number; to: number | null }
}
export interface Assessment {
  id: string; date: ISO; label: string; slot: string | null; weight: number | null; waist: number | null; stomach: number | null
  hip: number | null; arm: number | null; thigh: number | null; energy: number | null; clothes: number | null; note: string
}
export interface CycleEntry { id: string; date: ISO; bleeding: string; appetite: number | null; energy: number | null; bloating: number | null; mood: number | null; note: string }
export interface Review { week: ISO; at: number; workouts: number; energy: number | null; appetite: number | null; cravings: number | null; stress: number | null; sleep: number | null; well: string; hard: string; proud: string; easier: string; summary: string }
export type Intensity = 'gentle' | 'steady' | 'full'
export interface PhotoMeta { id: string; date: ISO; angle: 'front' | 'side' | 'back'; purpose: 'progress' }
export interface CustomTemplate { id: string; title: string; blocks: { ex: string; target: Target }[] }
export interface Supplement { id: string; name: string; dose: string; on: boolean }
export interface Reminder { on: boolean; time: string }
export interface Settings {
  name: string; birthYear: number | null; age: number | null; heightCm: number | null; startWeight: number | null; goalWeight: number | null
  target90: [number, number] | null; start: ISO; place: string; zone: string
  gym: { name: string; membership: string; open: string; close: string }
  time: string; duration: number; level: string; notes: string; goals: string[]
  schedule: Record<number, string>; theme: 'auto' | 'light' | 'dark'; sound: boolean; vibrate: boolean; rest: number
  water: number; protein: [number, number]; hideWeight: boolean; hideMeasures: boolean; cycleOn: boolean
  fasting: { on: boolean; hours: [number, number, number] }
  sets: 'auto' | 'two' | 'full'; focus: 'steady' | 'build' | 'swim'; monthlyPhotos: boolean
  reminders: Record<string, Reminder>; quiet: { from: string; to: string }
}
export interface State {
  app: 'bloom'; version: 1; rev: number; ready: boolean; settings: Settings; active: Active | null
  workouts: WorkoutRecord[]; activities: Activity[]; days: Record<ISO, DayLog>
  moves: { id: string; template: string; from: ISO; to: ISO | null }[]
  assessments: Assessment[]; photos: PhotoMeta[]; cycle: CycleEntry[]; reviews: Review[]
  weekPlans: Record<ISO, { intensity: Intensity; express?: ISO }>
  journey: Record<number, { challenge?: boolean; note?: string }>
  points: { id: string; date: ISO; key: string; label: string; pts: number }[]
  achievements: Record<string, ISO>
  garden: { pot: string; theme: string; hidden: string[] }
  habits: { id: string; name: string; on: boolean; auto?: string }[]
  homes: { id: string; name: string; items: { id: string; name: string; here: boolean }[] }[]
  bagItems: { id: string; name: string }[]
  supplements: Supplement[]
  smoke: { quit: ISO | null; lapses: { id: string; date: ISO }[]; notes: { id: string; date: ISO; text: string }[]; perDay: number | null; reached: Record<string, ISO> }
  templates: CustomTemplate[]; steps: Record<string, number>; notified: Record<string, number>; lastBackup: number | null
}
