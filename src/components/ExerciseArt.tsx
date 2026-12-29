import { useEffect, useRef, useState, type ReactNode } from 'react'
import { exercise } from '../lib/exercises'

// One figure, posed by joints. Hands and feet are placed; elbows and knees are solved with two-bone
// inverse kinematics, so every movement keeps believable proportions.
type P = [number, number]
interface Pose { s: P; p: P; w: P; a: P; w2?: P; a2?: P; eb?: number; kb?: number; kb2?: number; toe?: number; toe2?: number; head?: number }
type Spot = 'thigh' | 'thigh2' | 'shin' | 'glute' | 'core' | 'back' | 'chest' | 'shoulder' | 'upper' | 'fore'
interface Def { a: Pose; b?: Pose; fn?: (t: number) => Pose; hot: Spot[]; back?: (j: J, t: number) => ReactNode; front?: (j: J, t: number) => ReactNode; ms?: number; still?: boolean }
interface J { s: P; p: P; w: P; a: P; w2: P; a2: P; e: P; k: P; e2: P; k2: P }

const ik = (r: P, t: P, l1: number, l2: number, b: number): [P, P] => {
  const dx = t[0] - r[0], dy = t[1] - r[1], raw = Math.hypot(dx, dy) || 1
  const d = Math.min(raw, l1 + l2 - .2), ux = dx / raw, uy = dy / raw
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
  return [[r[0] + a * ux - h * b * uy, r[1] + a * uy + h * b * ux], [r[0] + ux * d, r[1] + uy * d]]
}
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  ...a, s: mix(a.s, b.s, t), p: mix(a.p, b.p, t), w: mix(a.w, b.w, t), a: mix(a.a, b.a, t),
  w2: a.w2 && mix(a.w2, b.w2 ?? a.w2, t), a2: a.a2 && mix(a.a2, b.a2 ?? a.a2, t),
  toe: (a.toe ?? 0) + ((b.toe ?? a.toe ?? 0) - (a.toe ?? 0)) * t, toe2: (a.toe2 ?? 0) + ((b.toe2 ?? a.toe2 ?? 0) - (a.toe2 ?? 0)) * t,
})
const ln = (a: P, b: P, w = 3, c = 'var(--art-metal)') => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />
const pad = (a: P, b: P, w = 8) => ln(a, b, w, 'var(--art-pad)')
const dot = (p: P, r: number, c = 'var(--art-pad)') => <circle cx={p[0]} cy={p[1]} r={r} fill={c} />
/** A weight stack whose top plates rise with the movement. */
const stack = (x: number, t: number, top = 12) => <g>{ln([x - 11, top], [x - 11, 134], 2)}{ln([x + 11, top], [x + 11, 134], 2)}{ln([x - 13, top], [x + 13, top], 3)}
  {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={x - 8} y={92 + i * 7 - (i < 3 ? t * 24 : 0)} width="16" height="5.6" rx="1.4" fill={i < 3 ? 'var(--art-plate)' : 'var(--art-metal)'} />)}
  {ln([x, top], [x, 92 - t * 24], 1.2)}</g>
const mat = <rect x="26" y="134" width="150" height="4" rx="2" fill="var(--art-pad)" />
const seat = (p: P, back = true, lean = 0) => <g>{pad([p[0] - 9, p[1] + 9], [p[0] + 17, p[1] + 9], 7)}{back && pad([p[0] - 11, p[1] + 2], [p[0] - 13 - lean, p[1] - 44], 7)}{ln([p[0] + 3, p[1] + 13], [p[0] + 3, 134], 4)}{ln([p[0] - 9, 134], [p[0] + 16, 134], 4)}</g>
const stride = (cx: number, amp: number, lift: number, hipY: number, lean = 0) => (t: number): Pose => {
  const f = (o: number): P => { const x = (t + o) * 2 * Math.PI; return [cx + Math.cos(x) * amp, 131 - Math.max(0, -Math.sin(x)) * lift] }
  const sw = Math.cos(t * 2 * Math.PI), y = hipY - Math.abs(Math.sin(t * 2 * Math.PI)) * 1.5
  return { p: [cx, y], s: [cx + 2 + lean, y - 38], a: f(0), a2: f(.5), w: [cx + 3 + lean - sw * amp * .8, y - 6 - Math.abs(sw) * 3], w2: [cx + 3 + lean + sw * amp * .8, y - 6 - Math.abs(sw) * 3], eb: 1 }
}
const deck = (tilt = 0) => <g transform={`rotate(${-tilt} 100 137)`}><rect x="50" y="135" width="104" height="6" rx="3" fill="var(--art-plate)" />{ln([146, 134], [154, 70], 3.5)}{ln([140, 72], [160, 68], 5, 'var(--art-pad)')}{ln([126, 86], [150, 84], 2.5)}</g>

const D: Record<string, Def> = {
  'leg-press': { a: { p: [62, 108], s: [38, 78], w: [66, 116], a: [102, 92], toe: -82 }, b: { p: [62, 108], s: [38, 78], w: [66, 116], a: [119, 82], toe: -82 }, hot: ['thigh', 'glute'],
    back: (j, t) => <g>{pad([28, 82], [52, 114], 9)}{pad([52, 115], [74, 118], 8)}{ln([58, 120], [58, 134], 4)}{ln([40, 134], [150, 134], 4)}{ln([84, 134], [156, 74], 3)}{ln([j.a[0] + 7, j.a[1] - 22], [j.a[0] + 11, j.a[1] + 14], 6, 'var(--art-plate)')}{stack(172, t, 40)}</g> },
  'hip-thrust': { a: { s: [58, 92], p: [90, 112], a: [124, 131], w: [86, 103] }, b: { s: [58, 92], p: [96, 90], a: [124, 131], w: [92, 82] }, hot: ['glute', 'thigh'],
    back: () => <g>{pad([46, 102], [62, 102], 10)}{ln([54, 106], [54, 134], 4)}{ln([40, 135], [150, 135], 4)}</g>, front: (j, t) => <g>{ln([j.p[0] + 1, j.p[1] - 9], [150, 104 - t * 14], 3)}{dot([j.p[0] + 1, j.p[1] - 9], 6)}{stack(164, t, 44)}</g> },
  'lat-pulldown': { a: { p: [84, 100], s: [82, 62], w: [97, 26], a: [110, 133] }, b: { p: [84, 100], s: [80, 62], w: [98, 58], a: [110, 133] }, hot: ['back', 'upper'],
    back: (j, t) => <g>{seat([84, 100], false)}{stack(158, t, 10)}{ln([96, 10], [158, 10], 4)}{ln([96, 10], j.w, 1.4)}</g>, front: j => <g>{ln([j.w[0] - 12, j.w[1] + 4], [j.w[0] + 12, j.w[1] - 4], 4)}{pad([98, 92], [112, 92], 9)}</g> },
  'chest-press': { a: { p: [80, 104], s: [76, 66], w: [92, 76], a: [106, 133] }, b: { p: [80, 104], s: [76, 66], w: [114, 70], a: [106, 133] }, hot: ['chest', 'upper'],
    back: (j, t) => <g>{seat([80, 104])}{stack(162, t, 40)}{ln([122, 40], [162, 40], 3)}</g>, front: j => <g>{ln([122, 40], [j.w[0] + 2, j.w[1] - 2], 3)}{ln([j.w[0], j.w[1] - 7], [j.w[0], j.w[1] + 7], 4.5, 'var(--art-plate)')}</g> },
  'triceps-pushdown': { a: { p: [86, 72], s: [89, 34], w: [106, 46], a: [84, 133] }, b: { p: [86, 72], s: [89, 34], w: [95, 71], a: [84, 133] }, hot: ['upper'],
    back: (j, t) => <g>{stack(150, t, 10)}{ln([112, 10], [150, 10], 4)}{ln([112, 10], j.w, 1.4)}</g>, front: j => ln([j.w[0] - 5, j.w[1] + 4], [j.w[0] + 5, j.w[1] - 2], 4) },
  'seated-row': { a: { p: [74, 106], s: [74, 68], w: [112, 74], a: [116, 120], toe: -70 }, b: { p: [74, 106], s: [71, 68], w: [86, 84], a: [116, 120], toe: -70 }, hot: ['back', 'upper'],
    back: (j, t) => <g>{seat([74, 106], false)}{ln([124, 108], [128, 132], 5, 'var(--art-plate)')}{stack(158, t, 30)}{ln([148, 80], j.w, 1.4)}</g>, front: j => ln([j.w[0], j.w[1] - 6], [j.w[0], j.w[1] + 6], 4.5) },
  'shoulder-press': { a: { p: [82, 102], s: [79, 64], w: [96, 54], a: [106, 133] }, b: { p: [82, 102], s: [79, 64], w: [87, 27], a: [106, 133] }, hot: ['shoulder', 'upper'],
    back: (_, t) => <g>{seat([82, 102])}{stack(158, t, 40)}{ln([126, 60], [158, 60], 3)}</g>, front: j => <g>{ln([128, 62], j.w, 3)}{ln([j.w[0] - 6, j.w[1]], [j.w[0] + 6, j.w[1]], 5, 'var(--art-plate)')}</g> },
  'ab-crunch': { a: { p: [84, 104], s: [80, 66], w: [94, 58], a: [108, 133] }, b: { p: [84, 104], s: [102, 71], w: [115, 68], a: [108, 133] }, hot: ['core'],
    back: (j, t) => <g>{seat([84, 104], false)}{ln([84, 98], [j.s[0] - 10, j.s[1]], 3)}{pad([j.s[0] - 9, j.s[1] - 4], [j.s[0] - 7, j.s[1] + 14], 7)}{stack(158, t, 40)}</g> },
  'leg-curl': { a: { p: [76, 88], s: [68, 51], w: [88, 78], a: [137, 82], toe: -70 }, b: { p: [76, 88], s: [68, 51], w: [88, 78], a: [108, 119], toe: 10 }, hot: ['thigh'],
    back: (_, t) => <g>{pad([68, 98], [98, 98], 8)}{pad([64, 90], [54, 48], 8)}{ln([82, 102], [82, 134], 4)}{ln([60, 134], [112, 134], 4)}{stack(170, t, 40)}</g>, front: j => <g>{ln(j.k, j.a, 2.5)}{dot([j.a[0] - 3, j.a[1] + 7], 5)}{pad([92, 78], [102, 78], 7)}</g> },
  'leg-extension': { a: { p: [76, 88], s: [68, 51], w: [80, 86], a: [104, 119], toe: 0 }, b: { p: [76, 88], s: [68, 51], w: [80, 86], a: [137, 84], toe: -70 }, hot: ['thigh'],
    back: (_, t) => <g>{pad([68, 98], [98, 98], 8)}{pad([64, 90], [54, 48], 8)}{ln([82, 102], [82, 134], 4)}{ln([60, 134], [112, 134], 4)}{stack(170, t, 40)}</g>, front: j => <g>{ln(j.k, j.a, 2.5)}{dot([j.a[0] + 4, j.a[1] - 6], 5)}</g> },
  'kickback': { a: { p: [82, 74], s: [102, 42], w: [124, 60], a: [86, 133], a2: [88, 118], toe2: 20 }, b: { p: [82, 74], s: [102, 42], w: [124, 60], a: [86, 133], a2: [40, 114], toe2: 70 }, hot: ['glute', 'thigh2'],
    back: (j, t) => <g>{ln([126, 134], [126, 56], 4)}{ln([70, 135], [140, 135], 4)}{pad([112, 52], [116, 72], 8)}{stack(166, t, 40)}{ln([110, 90], j.a2, 2.5)}{ln([j.a2[0] - 6, j.a2[1] - 8], [j.a2[0] - 4, j.a2[1] + 10], 5, 'var(--art-plate)')}</g> },
  'biceps-curl': { a: { p: [74, 102], s: [78, 64], w: [109, 84], a: [98, 133] }, b: { p: [74, 102], s: [78, 64], w: [98, 54], a: [98, 133] }, hot: ['upper'],
    back: (_, t) => <g>{seat([74, 102], false)}{pad([88, 84], [104, 92], 8)}{ln([98, 92], [98, 134], 4)}{stack(158, t, 40)}</g>, front: j => <g>{ln(j.e, j.w, 2.5)}{ln([j.w[0] - 5, j.w[1] - 4], [j.w[0] + 5, j.w[1] + 4], 4.5, 'var(--art-plate)')}</g> },
  'plank': { a: { s: [58, 102], p: [95, 110], a: [156, 126], w: [77, 122], toe: 70 }, b: { s: [58, 100.5], p: [95, 108.5], a: [156, 126], w: [77, 122], toe: 70 }, hot: ['core', 'shoulder'], back: () => mat, ms: 2600 },
  'lying-leg-curl': { a: { p: [92, 92], s: [54, 92], w: [44, 122], a: [152, 94], kb: 1, eb: -1, toe: 80 }, b: { p: [92, 92], s: [54, 92], w: [44, 122], a: [129, 63], kb: 1, eb: -1, toe: -20 }, hot: ['thigh'],
    back: (_, t) => <g>{pad([46, 101], [116, 101], 8)}{ln([70, 104], [70, 134], 4)}{ln([104, 104], [104, 134], 4)}{stack(174, t, 40)}</g>, front: j => dot([j.a[0] - 2, j.a[1] - 7], 5) },
  'assisted-pullup': { a: { s: [92, 54], p: [90, 92], w: [97, 16], a: [66, 124], toe: 160 }, b: { s: [92, 34], p: [90, 72], w: [98, 16], a: [66, 104], toe: 160 }, hot: ['back', 'upper'],
    back: (j, t) => <g>{ln([130, 10], [130, 134], 4)}{ln([90, 14], [130, 14], 4)}{ln([j.k[0], j.k[1] + 7], [130, j.k[1] + 7], 3)}{pad([j.k[0] - 24, j.k[1] + 7], [j.k[0] + 6, j.k[1] + 7], 7)}{stack(160, 1 - t, 14)}</g> },
  'cable-chest-press': { a: { p: [92, 72], s: [96, 34], w: [106, 46], a: [108, 133], a2: [72, 131], toe2: 25 }, b: { p: [92, 72], s: [97, 34], w: [134, 40], a: [108, 133], a2: [72, 131], toe2: 25 }, hot: ['chest', 'upper'], back: (j, t) => <g>{stack(36, t, 10)}{ln([47, 34], j.w, 1.4)}</g>, front: j => ln([j.w[0], j.w[1] - 5], [j.w[0], j.w[1] + 5], 4) },
  'cable-row': { a: { p: [82, 76], s: [84, 38], w: [121, 58], a: [84, 133] }, b: { p: [82, 76], s: [82, 38], w: [94, 62], a: [84, 133] }, hot: ['back', 'upper'], back: (j, t) => <g>{stack(164, t, 14)}{ln([152, 66], j.w, 1.4)}</g>, front: j => ln([j.w[0], j.w[1] - 6], [j.w[0], j.w[1] + 6], 4) },
  'cable-curl': { a: { p: [86, 72], s: [88, 34], w: [96, 72], a: [84, 133] }, b: { p: [86, 72], s: [88, 34], w: [105, 41], a: [84, 133] }, hot: ['upper'], back: (j, t) => <g>{stack(158, t, 14)}{ln([146, 130], j.w, 1.4)}</g>, front: j => ln([j.w[0] - 5, j.w[1]], [j.w[0] + 5, j.w[1]], 4) },
  'cable-kickback': { a: { p: [84, 74], s: [100, 40], w: [128, 58], a: [88, 133], a2: [96, 128] }, b: { p: [84, 74], s: [100, 40], w: [128, 58], a: [88, 133], a2: [40, 112], toe2: 40 }, hot: ['glute', 'thigh2'], back: (j, t) => <g>{stack(154, t, 14)}{ln([143, 130], j.a2, 1.4)}{ln([128, 52], [143, 52], 3)}</g>, front: j => dot(j.a2, 5) },
  'pull-through': { a: { p: [82, 80], s: [112, 57], w: [86, 98], a: [98, 133], eb: -1 }, b: { p: [98, 72], s: [100, 34], w: [100, 73], a: [98, 133], eb: -1 }, hot: ['glute', 'thigh'], back: (j, t) => <g>{stack(36, t, 40)}{ln([47, 126], j.w, 1.4)}</g> },
  'cable-crunch': { a: { p: [94, 102], s: [100, 65], w: [112, 52], a: [64, 131], toe: 160 }, b: { p: [94, 102], s: [118, 74], w: [130, 80], a: [64, 131], toe: 160 }, hot: ['core'], back: (j, t) => <g>{stack(164, t, 10)}{ln([136, 10], [164, 10], 4)}{ln([136, 10], j.w, 1.4)}{mat}</g> },
  'face-pull': { a: { p: [82, 72], s: [83, 34], w: [121, 28], a: [82, 133], eb: -1 }, b: { p: [82, 72], s: [82, 34], w: [98, 24], a: [82, 133], eb: -1 }, hot: ['shoulder', 'back'], back: (j, t) => <g>{stack(162, t, 10)}{ln([151, 28], j.w, 1.4)}</g> },
  'lateral-raise': { a: { p: [90, 72], s: [90, 34], w: [92, 73], a: [90, 133] }, b: { p: [90, 72], s: [90, 34], w: [128, 34], a: [90, 133] }, hot: ['shoulder'], back: (j, t) => <g>{stack(40, t, 14)}{ln([51, 130], j.w, 1.4)}</g> },
  'squat': { a: { p: [92, 72], s: [94, 34], w: [130, 40], a: [92, 133] }, b: { p: [72, 100], s: [92, 68], w: [130, 70], a: [92, 133] }, hot: ['thigh', 'glute'] },
  'glute-bridge': { a: { s: [54, 125], p: [91, 126], a: [118, 131], w: [90, 132] }, b: { s: [54, 125], p: [88, 106], a: [118, 131], w: [90, 132] }, hot: ['glute', 'thigh'], back: () => mat },
  'dead-bug': { a: { s: [62, 124], p: [100, 125], w: [64, 86], w2: [64, 86], a: [131, 95], a2: [131, 95], toe: -80, toe2: -80 }, b: { s: [62, 124], p: [100, 125], w: [64, 86], w2: [26, 112], a: [131, 95], a2: [160, 114], toe: -80, toe2: -60 }, hot: ['core'], back: () => mat, ms: 2600 },
  'bird-dog': { a: { s: [70, 96], p: [108, 98], w: [70, 133], a: [138, 131], w2: [70, 133], a2: [138, 131], kb: 1, kb2: 1, toe: 80, toe2: 80, eb: -1 }, b: { s: [70, 96], p: [108, 98], w: [70, 133], a: [138, 131], w2: [32, 88], a2: [168, 88], kb: 1, kb2: 1, toe: 80, toe2: 80, eb: -1 }, hot: ['core', 'glute', 'thigh2'], back: () => mat, ms: 2600 },
  'incline-pushup': { a: { s: [108, 66], p: [80, 92], w: [118, 103], a: [34, 132], toe: 40, eb: 1 }, b: { s: [116, 80], p: [84, 100], w: [118, 103], a: [34, 132], toe: 40, eb: 1 }, hot: ['chest', 'upper'], back: () => <g>{pad([112, 109], [160, 109], 8)}{ln([120, 112], [120, 134], 4)}{ln([152, 112], [152, 134], 4)}</g> },
  'side-leg-raise': { a: { s: [54, 122], p: [92, 125], w: [30, 128], a: [153, 131], a2: [153, 127], toe2: -30, toe: -10 }, b: { s: [54, 122], p: [92, 125], w: [30, 128], a: [153, 131], a2: [142, 90], toe2: -60, toe: -10 }, hot: ['glute', 'thigh2'], back: () => mat },
  'treadmill-walk': { a: {} as Pose, fn: stride(98, 17, 7, 73), hot: ['thigh', 'shin'], back: () => deck(), ms: 1500 },
  'easy-cardio': { a: {} as Pose, fn: stride(98, 15, 6, 73), hot: ['thigh'], back: () => deck(), ms: 1700 },
  'incline-walk': { a: {} as Pose, fn: stride(98, 17, 9, 73, 5), hot: ['glute', 'thigh', 'shin'], back: () => <g>{deck(3)}{ln([140, 140], [150, 146], 3)}</g>, ms: 1500 },
  'walk-jog': { a: {} as Pose, fn: stride(98, 23, 18, 75, 6), hot: ['thigh', 'shin'], back: () => deck(), ms: 900 },
  'outdoor-walk': { a: {} as Pose, fn: stride(96, 18, 7, 73), hot: ['thigh'], back: () => <g><path d="M14 136 C60 128 130 142 188 133" fill="none" stroke="var(--art-pad)" strokeWidth="5" strokeLinecap="round" /><path d="M160 134 C160 100 158 84 164 60 M164 66 C150 56 142 60 136 68 M164 62 C172 48 184 50 190 60 M164 60 C160 46 150 42 142 46 M164 60 C172 46 176 40 186 42" fill="none" stroke="var(--sage)" strokeWidth="3" strokeLinecap="round" /></g>, ms: 1500 },
  'bike': { a: {} as Pose, fn: t => { const x = t * 2 * Math.PI, c: P = [100, 114]; return { p: [78, 72], s: [98, 40], w: [124, 60], a: [c[0] + Math.cos(x) * 11, c[1] + Math.sin(x) * 11], a2: [c[0] - Math.cos(x) * 11, c[1] - Math.sin(x) * 11] } }, hot: ['thigh'], ms: 1400,
    back: j => <g>{pad([66, 80], [88, 80], 7)}{ln([78, 82], [88, 134], 4)}{ln([60, 135], [144, 135], 4)}{ln([134, 134], [126, 58], 4)}<circle cx="122" cy="116" r="15" fill="none" stroke="var(--art-plate)" strokeWidth="4" />{ln(j.a, j.a2, 3)}{ln([118, 60], [132, 56], 4)}</g> },
  'elliptical': { a: {} as Pose, fn: t => { const x = t * 2 * Math.PI, f = (o: number): P => [96 + Math.cos(x + o) * 20, 124 + Math.sin(x + o) * 7]; const sw = Math.cos(x) * 10; return { p: [94, 68], s: [98, 30], w: [126 - sw, 52], w2: [126 + sw, 52], a: f(0), a2: f(Math.PI) } }, hot: ['thigh', 'upper'], ms: 1700,
    back: j => <g>{ln([j.a[0] - 10, j.a[1] + 5], [148, 118], 4, 'var(--art-plate)')}{ln([j.a2[0] - 10, j.a2[1] + 5], [148, 118], 4)}<circle cx="150" cy="116" r="15" fill="none" stroke="var(--art-plate)" strokeWidth="4" />{ln([60, 137], [166, 137], 4)}{ln(j.w, [138, 116], 3)}{ln(j.w2, [138, 116], 3)}</g> },
  'swim': { a: {} as Pose, fn: t => { const x = t * 2 * Math.PI, k = Math.sin(x * 2) * 5; const h = (o: number): P => [128 + Math.cos(x + o) * 36, 80 + Math.sin(x + o) * 20]; return { s: [122, 82], p: [84, 86], w: h(0), w2: h(Math.PI), a: [24, 90 + k], a2: [24, 90 - k], toe: 100, toe2: 100, eb: -1 } }, hot: ['back', 'shoulder', 'core'], ms: 2600, 
    back: () => <path d="M8 84 q12 -7 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V140 H8Z" fill="var(--water-soft)" />, front: () => <g fill="none" stroke="var(--water)" strokeWidth="2.5" strokeLinecap="round" opacity=".8"><path d="M12 98 q12 -7 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t20 0" /><path d="M24 114 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0" opacity=".6" /></g> },
  'hip-flexor': { a: { p: [88, 98], s: [89, 60], w: [118, 92], a: [122, 133], a2: [46, 131], toe2: 100, eb: 1 }, b: { p: [96, 101], s: [97, 63], w: [120, 94], a: [122, 133], a2: [46, 131], toe2: 100, eb: 1 }, hot: ['thigh2', 'glute'], back: () => mat, ms: 3600 },
  'hamstring': { a: { p: [68, 125], s: [74, 87], w: [104, 110], a: [128, 129], toe: -80 }, b: { p: [68, 125], s: [94, 97], w: [124, 119], a: [128, 129], toe: -80 }, hot: ['thigh'], back: () => mat, ms: 3600 },
  'chest-opener': { a: { p: [96, 72], s: [97, 34], w: [86, 70], a: [96, 133], eb: 1 }, b: { p: [98, 72], s: [95, 34], w: [66, 58], a: [96, 133], eb: 1 }, hot: ['chest', 'shoulder'], ms: 3600 },
  'child-pose': { a: { p: [116, 112], s: [79, 119], w: [46, 130], a: [122, 131], kb: 1, toe: 100 }, b: { p: [119, 114], s: [82, 122], w: [44, 131], a: [122, 131], kb: 1, toe: 100 }, hot: ['back'], back: () => mat, ms: 3800 },
  'figure-four': { a: { s: [54, 124], p: [92, 125], w: [92, 104], a: [121, 107], a2: [112, 97], toe: -70, toe2: -60 }, b: { s: [54, 124], p: [92, 124], w: [92, 100], a: [114, 90], a2: [104, 88], toe: -70, toe2: -60 }, hot: ['glute'], back: () => mat, ms: 3600 },
}

const SKIN = 'var(--art-skin)', LEG = 'var(--art-leg)', TOP = 'var(--art-top)'
function Limb({ a, b, w, c }: { a: P; b: P; w: number; c: string }) { return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" /> }
function Foot({ at, deg }: { at: P; deg: number }) { const r = deg * Math.PI / 180; return <line x1={at[0]} y1={at[1]} x2={at[0] + Math.cos(r) * 8} y2={at[1] + Math.sin(r) * 8} stroke="var(--art-shoe)" strokeWidth="6.5" strokeLinecap="round" /> }

function Figure({ def, t, raw }: { def: Def; t: number; raw: number }) {
  const q = def.fn ? def.fn(raw) : blend(def.a, def.b ?? def.a, t)
  const [e, w] = ik(q.s, q.w, 20, 19, q.eb ?? 1), [k, a] = ik(q.p, q.a, 31, 31, q.kb ?? -1)
  const [e2, w2] = q.w2 ? ik(q.s, q.w2, 20, 19, q.eb ?? 1) : [e, w], [k2, a2] = q.a2 ? ik(q.p, q.a2, 31, 31, q.kb2 ?? q.kb ?? -1) : [k, a]
  const j: J = { s: q.s, p: q.p, w, a, w2, a2, e, k, e2, k2 }
  const L = Math.hypot(q.s[0] - q.p[0], q.s[1] - q.p[1]) || 1, u: P = [(q.s[0] - q.p[0]) / L, (q.s[1] - q.p[1]) / L], n: P = [-u[1], u[0]]
  const head: P = [q.s[0] + u[0] * 15, q.s[1] + u[1] * 15], bun: P = [head[0] - n[0] * 7.5 + u[0] * 4.5, head[1] - n[1] * 7.5 + u[1] * 4.5]
  const m = (x: P, y: P, f = .5) => mix(x, y, f), hot = (s: Spot) => def.hot.includes(s)
  const glow = (p: P, r: number, key: string) => <circle key={key} cx={p[0]} cy={p[1]} r={r} className="hot" />
  const phase = def.fn ? (1 - Math.cos(raw * 2 * Math.PI)) / 2 : t
  return <>
    {def.back?.(j, phase)}
    {q.a2 && <g opacity=".72"><Limb a={q.p} b={k2} w={11} c={LEG} /><Limb a={k2} b={a2} w={8.5} c={LEG} /><Foot at={a2} deg={q.toe2 ?? 0} /></g>}
    {q.w2 && <g opacity=".72"><Limb a={q.s} b={e2} w={6.5} c={SKIN} /><Limb a={e2} b={w2} w={5.5} c={SKIN} /></g>}
    <Limb a={q.s} b={m(q.s, head, .7)} w={6} c={SKIN} />
    <Limb a={q.p} b={k} w={12} c={LEG} /><Limb a={k} b={a} w={9} c={LEG} /><Foot at={a} deg={q.toe ?? 0} />
    <Limb a={m(q.p, q.s, .1)} b={m(q.p, q.s, .92)} w={14} c={TOP} /><circle cx={q.p[0]} cy={q.p[1]} r="7.6" fill={LEG} />
    <circle cx={bun[0]} cy={bun[1]} r="4.2" fill="var(--art-hair)" /><circle cx={head[0]} cy={head[1]} r="8" fill={SKIN} />
    <path d={`M${head[0] + u[0] * 8} ${head[1] + u[1] * 8} A8 8 0 0 ${n[0] * u[1] - n[1] * u[0] > 0 ? 1 : 0} ${head[0] - n[0] * 7.2 - u[0] * 3.5} ${head[1] - n[1] * 7.2 - u[1] * 3.5} Q${head[0] - n[0]} ${head[1] - n[1]} ${head[0] + u[0] * 8} ${head[1] + u[1] * 8}Z`} fill="var(--art-hair)" />
    <g className="hots">
      {hot('thigh') && glow(m(q.p, k, .55), 5.5, 'th')}{hot('thigh2') && glow(m(q.p, k2, .55), 5.5, 'th2')}{hot('shin') && glow(m(k, a, .35), 4.5, 'sh')}
      {hot('glute') && glow([q.p[0] - n[0] * 3, q.p[1] - n[1] * 3], 6.5, 'gl')}{hot('core') && glow([m(q.p, q.s, .42)[0] + n[0] * 3, m(q.p, q.s, .42)[1] + n[1] * 3], 6, 'co')}
      {hot('back') && glow([m(q.p, q.s, .72)[0] - n[0] * 3, m(q.p, q.s, .72)[1] - n[1] * 3], 6.5, 'ba')}{hot('chest') && glow([m(q.p, q.s, .78)[0] + n[0] * 3.5, m(q.p, q.s, .78)[1] + n[1] * 3.5], 6, 'ch')}
    </g>
    <Limb a={q.s} b={e} w={7.2} c={SKIN} /><Limb a={e} b={w} w={6} c={SKIN} /><circle cx={w[0]} cy={w[1]} r="3.6" fill={SKIN} />
    <g className="hots">{hot('shoulder') && glow(q.s, 5, 'so')}{hot('upper') && glow(m(q.s, e, .55), 4.2, 'up')}{hot('fore') && glow(m(e, w), 4, 'fo')}</g>
    {def.front?.(j, phase)}
  </>
}
/** Front view for the movements that go sideways. */
function Sideways({ t, id }: { t: number; id: string }) {
  const seatd = id === 'hip-abductor', s = seatd ? 1 : 0
  const hy = seatd ? 98 : 78, sy = hy - 38, kx = seatd ? 13 + t * 20 : 12 + t * 7, ky = seatd ? 108 : 104, ax = seatd ? 12 + t * 20 : 13 + t * 12
  const side = (d: number) => <g key={d}><Limb a={[100 + d * 7, hy]} b={[100 + d * kx, ky]} w={12} c={LEG} /><Limb a={[100 + d * kx, ky]} b={[100 + d * ax, 131]} w={9} c={LEG} /><Foot at={[100 + d * ax, 132]} deg={d > 0 ? 20 : 160} />
    <Limb a={[100 + d * 11, sy + 2]} b={[100 + d * 19, sy + 20]} w={7} c={SKIN} /><Limb a={[100 + d * 19, sy + 20]} b={[100 + d * (seatd ? 20 : 8), sy + (seatd ? 38 : 24)]} w={6} c={SKIN} />
    <circle cx={100 + d * 11} cy={hy + 1} r="5.5" className="hot" />{seatd && pad([100 + d * (kx + 8), ky - 7], [100 + d * (kx + 8), ky + 9], 6)}</g>
  return <>{seatd && <g>{pad([84, 56], [116, 56], 9)}{pad([84, 60], [84, 98], 9)}{pad([116, 60], [116, 98], 9)}<rect x="82" y="56" width="36" height="48" rx="5" fill="var(--art-pad)" />{pad([82, 108], [118, 108], 9)}{ln([100, 112], [100, 134], 5)}{ln([80, 135], [120, 135], 4)}{stack(168, t, 40)}</g>}
    {side(-1)}{side(1)}<Limb a={[100, sy + 5]} b={[100, hy - 4]} w={23} c={TOP} /><circle cx="100" cy={hy} r="10" fill={LEG} />
    {!s && <path d={`M${100 - kx - 5} ${ky - 6} Q100 ${ky + 2} ${100 + kx + 5} ${ky - 6}`} fill="none" stroke="var(--terra)" strokeWidth="4" strokeLinecap="round" />}
    <Limb a={[100, sy]} b={[100, sy - 9]} w={6} c={SKIN} /><circle cx="100" cy={sy - 23} r="4.6" fill="var(--art-hair)" /><circle cx="100" cy={sy - 15} r="8.2" fill={SKIN} /><path d={`M92 ${sy - 15} A8.2 8.2 0 0 1 108 ${sy - 15} Q100 ${sy - 21} 92 ${sy - 15}Z`} fill="var(--art-hair)" /></>
}

export function ExerciseArt({ id, still, small }: { id: string; still?: boolean; small?: boolean }) {
  const def = D[id], front = id === 'hip-abductor' || id === 'band-walk'
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [play, setPlay] = useState(!still && !reduced), [raw, setRaw] = useState(still || reduced ? (def?.fn ? .1 : .5) : 0)
  const at = useRef(raw)
  useEffect(() => {
    if (!play) return
    let f = 0, last = performance.now()
    const ms = def?.fn ? def.ms ?? 1500 : (def?.ms ?? 1900) * 2
    const step = (n: number) => { at.current = (at.current + (n - last) / ms) % 1; last = n; setRaw(at.current); f = requestAnimationFrame(step) }
    f = requestAnimationFrame(step)
    return () => cancelAnimationFrame(f)
  }, [play, def])
  if (!def && !front) return null
  const tri = raw < .5 ? raw * 2 : 2 - raw * 2, t = tri * tri * (3 - 2 * tri)
  const svg = <svg viewBox="0 0 200 150" className="exart" role="img" aria-label={`${exercise(id).name}, demonstration`}>{front ? <Sideways t={t} id={id} /> : <Figure def={def} t={t} raw={raw} />}</svg>
  if (small || still) return svg
  return <div className="exstage">{svg}<button className="explay" onClick={() => setPlay(!play)} aria-label={play ? 'Pause demonstration' : 'Play demonstration'}>{play ? <svg viewBox="0 0 20 20" width="16"><path d="M6 4v12M14 4v12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg> : <svg viewBox="0 0 20 20" width="16"><path d="M6 4l10 6-10 6z" fill="currentColor" /></svg>}</button></div>
}
