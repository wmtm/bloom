import { useState } from 'react'
import { stageOf, STAGE_NAMES, total } from '../lib/garden'
import { today } from '../lib/date'
import type { State } from '../lib/types'

const leaf = (l: number, w: number) => `M0 0 C${l * .2} ${-w}, ${l * .7} ${-w}, ${l} 0 C${l * .7} ${w * .75}, ${l * .25} ${w * .8}, 0 0Z`
export function Leaf({ x, y, r, l, w, c = 'var(--leaf)', v = true }: { x: number; y: number; r: number; l: number; w: number; c?: string; v?: boolean }) {
  return <g transform={`translate(${x} ${y}) rotate(${r})`}><path d={leaf(l, w)} fill={c} />{v && l > 11 && <path d={`M${l * .08} 0 Q${l * .5} ${-w * .12} ${l * .86} 0`} stroke="var(--leaf-vein)" strokeWidth=".9" fill="none" strokeLinecap="round" />}</g>
}
const ring = (n: number, d: string, fill: string | ((i: number) => string), off = 0, extra?: object) => Array.from({ length: n }, (_, i) => <path key={`${off}-${i}`} d={d} fill={typeof fill === 'function' ? fill(i) : fill} transform={`rotate(${i * 360 / n + off})`} {...extra} />)
const petal = (l: number, w: number, notch = 0) => `M0 0 C${-w * .7} ${-l * .3}, ${-w} ${-l * .85}, ${-w * .22} ${-l} Q0 ${-l + notch} ${w * .22} ${-l} C${w} ${-l * .85}, ${w * .7} ${-l * .3}, 0 0Z`

/** The companion's own flower: five soft peach petals. */
function Flower({ x, y, s, r = 0, c = 'var(--petal)', open = 1 }: { x: number; y: number; s: number; r?: number; c?: string; open?: number }) {
  if (open < .5) return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M0 2 C-6 -3 -5 -12 0 -16 C5 -12 6 -3 0 2Z" fill={c} /><path d="M0 3 C-6 1 -6 -5 -4 -8 Q0 -3 0 3 Q0 -3 4 -8 C6 -5 6 1 0 3Z" fill="var(--leaf)" /></g>
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{ring(5, petal(15, 9, 2.5), c)}{ring(5, 'M0 -2 L0 -9', 'none', 0, { stroke: 'var(--petal-deep)', strokeWidth: 1, strokeLinecap: 'round', opacity: .6 })}<circle r="3.4" fill="var(--pollen)" />{ring(6, 'M-.5 -5.6 a.9 .9 0 1 1 1 0z', 'var(--petal-deep)', 20)}</g>
}
const POTS: Record<string, { a: string; b: string; line?: string }> = {
  clay: { a: '#C08A74', b: '#A46C58' }, sage: { a: '#8CA892', b: '#6C8973', line: '#E9E3D3' }, lilac: { a: '#C5B8D9', b: '#A596BF', line: '#F3EEF8' },
  basalt: { a: '#66706A', b: '#4B5550' }, gold: { a: '#FBF7EE', b: '#E6DCC8', line: '#C9A35C' },
}
function Pot({ id, x, y }: { id: string; x: number; y: number }) {
  const p = POTS[id] ?? POTS.clay
  return <g transform={`translate(${x} ${y})`}><path d="M-27 6 L-20 42 Q-19 47 -13 47 H13 Q19 47 20 42 L27 6Z" fill={p.a} /><path d="M8 6 L6 47 H13 Q19 47 20 42 L27 6Z" fill={p.b} opacity=".55" /><rect x="-30" y="-3" width="60" height="11" rx="4" fill={p.a} /><rect x="-30" y="5" width="60" height="3" rx="1.5" fill={p.b} opacity=".6" />
    {p.line && <path d={id === 'gold' ? 'M-29 0 H29' : 'M-23.5 20 Q-12 26 0 20 T23.5 20'} stroke={p.line} strokeWidth="2.2" fill="none" strokeLinecap="round" />}{id === 'basalt' && [[-12, 18], [4, 28], [-4, 36], [13, 17], [-15, 30]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.4" fill="#8D978F" />)}<ellipse cx="0" cy="-2" rx="25" ry="3.2" fill="#5B463B" /></g>
}
/** Everything about the plant follows from its stage. It only ever grows. */
export function Plant({ stage, x = 0, y = 0 }: { stage: number; x?: number; y?: number }) {
  if (stage === 0) return <g transform={`translate(${x} ${y})`} className="sway"><path d="M0 0 Q-1 -8 1 -15" stroke="var(--stem)" strokeWidth="2.6" fill="none" strokeLinecap="round" /><Leaf x={1} y={-14} r={-32} l={13} w={6} /><Leaf x={1} y={-14} r={-148} l={13} w={6} /></g>
  const g = stage / 13, H = 30 + 100 * Math.pow(g, .8)
  const at = (t: number): [number, number] => [Math.sin(t * 2.6) * 7 * (.4 + g), -t * H]
  const stem = Array.from({ length: 13 }, (_, i) => at(i / 12)).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  const pairs = Math.min(8, 1 + Math.round(stage * .62)), flowers = Math.max(0, stage - 5)
  const tips: [number, number, number][] = []
  const branches = Math.min(6, Math.max(0, stage - 4))
  const arms = Array.from({ length: branches }, (_, i) => {
    const [bx, by] = at(.36 + i * .1), d = i % 2 ? -1 : 1, L = 20 + 14 * g + (branches - i) * 2.6
    const ex = bx + d * L, ey = by - L * .72
    tips.push([ex, ey, d * 26])
    return <g key={i}><path d={`M${bx} ${by} Q${bx + d * L * .75} ${by - 3} ${ex} ${ey}`} stroke="var(--stem)" strokeWidth="2.2" fill="none" strokeLinecap="round" /><Leaf x={bx + d * L * .55} y={by - L * .2} r={d > 0 ? 12 : 168} l={13 + 5 * g} w={5.5} c="var(--leaf-2)" /></g>
  })
  const top = at(1), heads: [number, number, number][] = [[top[0], top[1] - 2, 0], ...tips]
  return <g transform={`translate(${x} ${y})`} className="sway">{arms}<path d={stem} stroke="var(--stem)" strokeWidth={2.6 + g * 1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {Array.from({ length: pairs }, (_, i) => { const t = (i + .7) / (pairs + .3), [lx, ly] = at(t), l = (17 + 11 * g) * (1.12 - t * .55); return <g key={i}><Leaf x={lx} y={ly} r={-14 - t * 34} l={l} w={l * .42} c={i % 2 ? 'var(--leaf)' : 'var(--leaf-2)'} /><Leaf x={lx} y={ly - 3} r={-166 + t * 34} l={l * .95} w={l * .4} c={i % 2 ? 'var(--leaf-2)' : 'var(--leaf)'} /></g> })}
    {stage < 5 && <><Leaf x={top[0]} y={top[1]} r={-62} l={12} w={4.6} c="var(--leaf-3)" /><Leaf x={top[0]} y={top[1]} r={-116} l={12} w={4.6} c="var(--leaf-3)" /></>}
    {stage >= 5 && heads.slice(0, flowers + 1).map((h, i) => <Flower key={i} x={h[0]} y={h[1]} r={h[2]} s={(i ? .72 : .95) + g * .22} open={i < flowers ? 1 : 0} c={i % 3 === 1 ? 'var(--petal-2)' : i % 3 === 2 ? 'var(--petal-3)' : 'var(--petal)'} />)}
  </g>
}
export function Companion({ state, size = 120 }: { state: State; size?: number }) {
  const st = stageOf(total(state)), top = st === 0 ? 34 : 62 + 100 * Math.pow(st / 13, .8), w = Math.max(74, (top + 54) * .62)
  return <svg viewBox={`${-w / 2} ${-top} ${w} ${top + 54}`} height={size * Math.min(1, .62 + st * .045)} role="img" aria-label={`Your plant: ${STAGE_NAMES[st]}`} style={{ overflow: 'visible' }}><Plant stage={st} y={-2} /><Pot id={state.garden.pot} x={0} y={0} /></svg>
}

function Butterfly({ x, y, c, d, onTap }: { x: number; y: number; c: string; d: number; onTap: () => void }) {
  return <g transform={`translate(${x} ${y})`}><g className="flit" style={{ animationDelay: `${d}s`, cursor: 'pointer' }} onClick={onTap}><circle r="16" fill="transparent" /><g className="wing"><path d="M0 0 C-4 -12 -17 -12 -14 -2 C-18 6 -6 11 0 1Z" fill={c} /><path d="M0 0 C4 -12 17 -12 14 -2 C18 6 6 11 0 1Z" fill={c} /></g><path d="M0 -5 V6" stroke="#4B4540" strokeWidth="1.8" strokeLinecap="round" /></g></g>
}
export const seasonOf = (iso: string) => { const m = Number(iso.slice(5, 7)); return m === 12 || m <= 2 ? 'summer' : m <= 5 ? 'autumn' : m <= 8 ? 'winter' : 'spring' }
const SKIES: Record<string, { sky: [string, string]; hill: string; ground: string; sun: string; drift: string }> = {
  summer: { sky: ['#FBEBDD', '#EEF1E2'], hill: '#B9CBB3', ground: '#9DB69C', sun: '#F3C9A8', drift: '#D98A6E' }, autumn: { sky: ['#F8E8CF', '#F1ECDD'], hill: '#C9C6A2', ground: '#AEB48C', sun: '#EFC58A', drift: '#C99A5B' },
  winter: { sky: ['#E3EAEB', '#F1F1EA'], hill: '#B2C4BE', ground: '#95AEA2', sun: '#F6EBD2', drift: '#FFFFFF' }, spring: { sky: ['#ECE5F3', '#F4F0E8'], hill: '#BACBB4', ground: '#9DB69C', sun: '#F6DDBF', drift: '#B7A2D2' },
  lagoon: { sky: ['#F7DCCF', '#D9E9E6'], hill: '#9FC5C4', ground: '#D9CBAA', sun: '#F6B99B', drift: '#FFFFFF' }, flame: { sky: ['#F9DDC6', '#F6EBDB'], hill: '#C5BE95', ground: '#A9B188', sun: '#EFA98A', drift: '#CE5F42' },
  evening: { sky: ['#2E3450', '#6D6485'], hill: '#3D5151', ground: '#34483F', sun: '#F3E9CF', drift: '#E9DDAE' },
}
export function Garden({ state, unlocked, onTalk }: { state: State; unlocked: Set<string>; onTalk: (t: string) => void }) {
  const [wig, setWig] = useState(0)
  const st = stageOf(total(state)), th = SKIES[state.garden.theme === 'season' ? seasonOf(today()) : state.garden.theme] ?? SKIES.summer
  const has = (id: string) => unlocked.has(id) && !state.garden.hidden.includes(id)
  const lines = ['No rush. Roots grow quietly.', 'I like it when you stop by.', 'You water me, I bloom for you.', 'Rest days are my favourite, too.', 'Look at us, growing.']
  const tap = () => { setWig(w => w + 1); onTalk(lines[wig % lines.length]) }
  return <svg viewBox="0 0 340 330" className="garden" role="group" aria-label={`Your garden. ${STAGE_NAMES[st]}.`}>
    <defs><linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={th.sky[0]} /><stop offset="1" stopColor={th.sky[1]} /></linearGradient></defs>
    <rect width="340" height="330" fill="url(#gsky)" /><circle cx="262" cy="74" r="26" fill={th.sun} />
    <path d="M0 214 C24 206 34 176 50 170 L62 146 L72 168 C96 176 104 196 128 204 C168 214 190 184 226 188 C262 192 292 178 340 200 V330 H0Z" fill={th.hill} opacity=".75" />
    <path d="M0 246 C80 226 240 230 340 248 V330 H0Z" fill={th.ground} />
    {[[26, 262], [312, 266], [70, 306], [286, 312]].map(([a, b], i) => <g key={i}><Leaf x={a} y={b} r={-70} l={22} w={5} c="var(--leaf-2)" v={false} /><Leaf x={a} y={b} r={-104} l={26} w={5} c="var(--leaf)" v={false} /><Leaf x={a} y={b} r={-136} l={19} w={5} c="var(--leaf-2)" v={false} /></g>)}
    {Array.from({ length: 7 }, (_, i) => <path key={i} className="drift" style={{ animationDelay: `${-i * 2.3}s`, animationDuration: `${13 + i}s` }} d={leaf(8, 3)} fill={th.drift} transform={`translate(${20 + i * 48} -10)`} />)}
    {has('lights') && <g><path d="M0 28 Q85 74 170 40 T340 34" fill="none" stroke="#6B6157" strokeWidth="1.4" />{[[30, 42], [72, 53], [118, 50], [162, 42], [206, 32], [250, 32], [300, 36]].map(([a, b], i) => <g key={i}><circle cx={a} cy={b + 6} r="9" fill="#F7DE9A" opacity=".35" /><circle cx={a} cy={b + 6} r="4" fill="#F6D47E" /></g>)}</g>}
    {has('bath') && <g transform="translate(58 246)"><ellipse cx="0" cy="0" rx="28" ry="7" fill="#CFC8BA" /><ellipse cx="0" cy="-1" rx="22" ry="4.4" fill="#A9CDD0" /><path d="M-6 6 L-4 34 H4 L6 6Z" fill="#BDB5A5" /><ellipse cx="0" cy="36" rx="14" ry="4" fill="#CFC8BA" /></g>}
    {has('lantern') && <g transform="translate(284 264)"><rect x="-13" y="-30" width="26" height="32" rx="4" fill="#4B5550" /><rect x="-9" y="-26" width="18" height="24" rx="2" fill="#F9E3AE" /><path d="M0 -6 C-4 -10 -2 -14 0 -19 C2 -14 4 -10 0 -6Z" fill="#E59B63" /><path d="M-15 -30 L0 -41 L15 -30Z" fill="#4B5550" /></g>}
    <ellipse cx="170" cy="307" rx="50" ry="7" fill="#26302A" opacity=".16" />
    <g onClick={tap} style={{ cursor: 'pointer' }} tabIndex={0} role="button" aria-label="Say hello to your plant" onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap() } }}><rect x="90" y="70" width="160" height="240" fill="transparent" /><g key={wig} className={wig ? 'wiggle' : ''} transform="translate(170 246) scale(1.22)"><Plant stage={st} y={-2} /></g><g transform="translate(170 246) scale(1.22)"><Pot id={state.garden.pot} x={0} y={0} /></g></g>
    {has('markers') && <g transform="translate(222 300) rotate(5)"><rect x="-2.5" y="-14" width="5" height="22" fill="#A98463" /><rect x="-23" y="-30" width="46" height="18" rx="3" fill="#C6A07C" /><text x="0" y="-17.5" textAnchor="middle" fontSize="10.5" fill="#4B3A2C" fontFamily="var(--serif)" fontStyle="italic">Bloom</text></g>}
    {has('can') && <g transform="translate(112 296)"><path d="M-14 -16 H10 L13 8 H-17Z" fill="#8CA892" /><path d="M10 -4 L28 -18" stroke="#8CA892" strokeWidth="5" strokeLinecap="round" /><path d="M-15 -10 C-32 -14 -32 6 -17 4" fill="none" stroke="#6C8973" strokeWidth="3.5" /><path d="M-12 -16 C-10 -28 6 -28 8 -16" fill="none" stroke="#6C8973" strokeWidth="3" /></g>}
    {has('white') && <Butterfly x={104} y={122} c="#FFFDF6" d={0} onTap={() => onTalk('A flutter of approval.')} />}{has('peach') && <Butterfly x={246} y={138} c="#E8BBA6" d={-2} onTap={() => onTalk('She comes back whenever you do.')} />}{has('violet') && <Butterfly x={78} y={176} c="#B6A5D0" d={-4} onTap={() => onTalk('Soft wings, strong flier.')} />}
    {has('pigeon') && <g transform="translate(300 226)" onClick={() => onTalk('A pink pigeon: once very rare, now thriving. Comebacks happen.')} style={{ cursor: 'pointer' }}><path d="M-26 8 C-20 -12 2 -16 10 -8 C12 -18 24 -18 25 -8 C25 0 18 10 6 14 C-6 18 -18 16 -26 8Z" fill="#E7B9B4" /><path d="M-26 8 C-34 10 -40 14 -44 20 C-34 20 -22 18 -14 13Z" fill="#A9766A" /><path d="M-18 4 C-8 -4 4 -2 6 6 C-2 14 -14 12 -18 4Z" fill="#B98A7D" /><circle cx="19" cy="-8" r="1.5" fill="#3b2f2c" /><path d="M25 -8 L32 -5 L25 -3Z" fill="#C5534A" /><path d="M-2 15 V24 M5 14 V24" stroke="#C5534A" strokeWidth="2" /></g>}
  </svg>
}

// ── Pressed flowers: one for every week of the journey ──────────────────────
export const FLOWERS: Record<string, { name: string; latin: string }> = {
  frangipani: { name: 'Frangipani', latin: 'Plumeria' }, hibiscus: { name: 'Hibiscus', latin: 'Hibiscus rosa-sinensis' }, jasmine: { name: 'Jasmine', latin: 'Jasminum' },
  trochetia: { name: 'Boucle d’oreille', latin: 'Trochetia boutoniana' }, bougainvillea: { name: 'Bougainvillea', latin: 'Bougainvillea glabra' }, orchid: { name: 'Vanilla orchid', latin: 'Vanilla planifolia' },
  waterlily: { name: 'Water lily', latin: 'Nymphaea' }, anthurium: { name: 'Anthurium', latin: 'Anthurium andraeanum' }, passionflower: { name: 'Passion flower', latin: 'Passiflora' },
  ylang: { name: 'Ylang-ylang', latin: 'Cananga odorata' }, strelitzia: { name: 'Bird of paradise', latin: 'Strelitzia reginae' }, flamboyant: { name: 'Flamboyant', latin: 'Delonix regia' }, jacaranda: { name: 'Jacaranda', latin: 'Jacaranda mimosifolia' },
}
const stemL = (d: string, w = 2.4) => <path d={d} stroke="var(--stem)" strokeWidth={w} fill="none" strokeLinecap="round" />
const G = ({ x, y, r = 0, s = 1, children }: { x: number; y: number; r?: number; s?: number; children: React.ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>
const HEADS: Record<string, () => React.ReactNode> = {
  frangipani: () => { const f = <>{ring(5, 'M0 0 C-12 -7 -11 -24 -2 -27 C8 -27 9 -12 0 0Z', '#FFFBF0', 0, { stroke: '#EBDDBE', strokeWidth: .6 })}{ring(5, 'M0 0 C-6 -4 -6 -12 -1 -14 C4 -13 4 -6 0 0Z', '#F4C65F')}</>; return <>{stemL('M50 118 Q52 80 60 44')}{stemL('M51 92 Q42 80 36 60', 1.9)}<Leaf x={50} y={104} r={-25} l={36} w={11} /><Leaf x={50} y={106} r={-158} l={34} w={10} c="var(--leaf-2)" /><G x={34} y={50} s={.78} r={-20}>{f}</G><G x={62} y={36} r={12}>{f}</G></> },
  hibiscus: () => <>{stemL('M50 118 Q53 86 50 54')}<Leaf x={51} y={96} r={-28} l={32} w={13} /><Leaf x={51} y={104} r={-152} l={32} w={13} c="var(--leaf-2)" /><G x={50} y={44}>{ring(5, 'M0 0 C-17 -8 -20 -28 -9 -33 Q0 -28 9 -33 C20 -28 17 -8 0 0Z', i => i % 2 ? '#E29A86' : '#DB8C78')}<circle r="7" fill="#A44A48" /><path d="M0 0 Q8 -12 20 -21" stroke="#F0CDA0" strokeWidth="3" fill="none" strokeLinecap="round" />{[[20, -24], [23, -20], [17, -20], [21, -17], [15, -16]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.9" fill="#E9B44C" />)}</G></>,
  jasmine: () => { const f = <>{ring(5, petal(13, 6), '#FFFDF7', 0, { stroke: '#E4DCCB', strokeWidth: .6 })}<circle r="2" fill="#E6CE8A" /></>; return <>{stemL('M50 118 C40 90 62 70 50 28')}{[[48, 100, -30], [49, 92, -150], [54, 76, -25], [53, 66, -155], [52, 50, -35]].map(([a, b, r]) => <Leaf key={b} x={a} y={b} r={r} l={22} w={6.5} />)}<G x={50} y={24}>{f}</G><G x={30} y={42} s={.85}>{f}</G><G x={71} y={40} s={.85} r={20}>{f}</G><G x={34} y={66} s={.65}>{f}</G><path d="M70 58 l5 -10" stroke="#EFE3E4" strokeWidth="4" strokeLinecap="round" /></> },
  trochetia: () => { const bell = <><path d="M0 0 C-5 1 -6 7 -8 12 Q0 8 8 12 C6 7 5 1 0 0Z" fill="var(--leaf)" /><path d="M-9 8 C-17 20 -18 32 -15 39 Q-10 34 -7 40 Q0 34 7 40 Q10 34 15 39 C18 32 17 20 9 8 Q0 5 -9 8Z" fill="#CF5B4B" /><path d="M-6 12 Q-9 26 -7 38 M0 11 V36 M6 12 Q9 26 7 38" stroke="#A73F38" strokeWidth="1" fill="none" /><path d="M0 34 V46" stroke="#F1D7B6" strokeWidth="2.4" strokeLinecap="round" /></>; return <>{stemL('M22 116 C24 70 38 30 64 18')}{stemL('M50 28 Q62 32 64 42', 1.8)}{stemL('M34 52 Q38 60 38 68', 1.8)}<Leaf x={62} y={18} r={-10} l={30} w={11} /><Leaf x={44} y={32} r={-140} l={28} w={11} c="var(--leaf-2)" /><Leaf x={27} y={78} r={-165} l={22} w={9} /><G x={66} y={42}>{bell}</G><G x={39} y={68} s={.82}>{bell}</G></> },
  bougainvillea: () => { const f = <>{ring(3, 'M0 2 C-14 -4 -13 -20 0 -26 C13 -20 14 -4 0 2Z', i => ['#B5628F', '#C27BA3', '#AA5684'][i], 0, { stroke: '#94476F', strokeWidth: .4 })}{ring(3, 'M0 0 L0 -7', 'none', 60, { stroke: '#F4E3C2', strokeWidth: 1.4 })}<circle r="2.4" fill="#FFF3D6" /></>; return <>{stemL('M30 118 C34 86 44 60 62 22')}<Leaf x={34} y={94} r={-20} l={24} w={9} /><Leaf x={38} y={82} r={-160} l={22} w={9} c="var(--leaf-2)" /><Leaf x={50} y={52} r={-150} l={20} w={8} /><G x={62} y={28} s={.8}>{f}</G><G x={38} y={42} r={40} s={.72}>{f}</G><G x={70} y={58} r={-30} s={.72}>{f}</G><G x={48} y={68} r={15} s={.62}>{f}</G></> },
  orchid: () => <>{stemL('M30 118 C28 84 44 70 48 50')}<Leaf x={31} y={98} r={-18} l={40} w={11} /><Leaf x={31} y={82} r={-165} l={28} w={10} c="var(--leaf-2)" /><G x={52} y={42}>{ring(5, petal(30, 7.5), i => i % 2 ? '#DDE2AE' : '#E8EBC4', 0, { stroke: '#BCC58A', strokeWidth: .6 })}<path d="M0 -4 C-9 2 -11 14 -8 20 Q-4 17 0 21 Q4 17 8 20 C11 14 9 2 0 -4Z" fill="#F4D98B" /><path d="M0 2 C-4 6 -4 12 0 15 C4 12 4 6 0 2Z" fill="#C98E46" /></G></>,
  waterlily: () => <><path d="M8 88 Q30 72 58 80 L50 90 L64 84 Q88 84 94 92 Q70 108 44 105 Q18 102 8 88Z" fill="var(--leaf)" /><path d="M14 104 q10 -4 20 0 t20 0 t20 0" stroke="#9FC5C4" strokeWidth="2" fill="none" strokeLinecap="round" /><G x={50} y={74}>{[-78, -58, 58, 78].map(r => <path key={r} d={petal(36, 8)} fill="#E9C6CC" transform={`rotate(${r})`} />)}{[-42, -24, 24, 42].map(r => <path key={r} d={petal(40, 9)} fill="#F2D8DA" transform={`rotate(${r})`} />)}{[-10, 10, 0].map(r => <path key={r} d={petal(38, 9)} fill="#FAEBE9" transform={`rotate(${r})`} stroke="#E9CBCB" strokeWidth=".5" />)}{[-20, -8, 6, 18].map(r => <path key={r} d="M0 0 V-14" stroke="#E5B34F" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${r})`} />)}</G></>,
  anthurium: () => <>{stemL('M52 118 Q46 90 50 58', 2.8)}{stemL('M52 118 Q66 104 72 92')}<path d="M72 94 C58 88 62 70 74 74 C84 64 98 78 90 90 C86 98 78 98 72 94Z" fill="var(--leaf)" transform="rotate(14 76 84)" /><path d="M50 62 C20 58 18 24 40 22 C48 22 50 28 52 32 C58 22 76 22 78 38 C78 52 62 62 50 62Z" fill="#CC6F5E" /><path d="M50 60 C48 48 48 40 52 33 M50 60 C38 54 30 44 32 34 M50 60 C64 54 70 46 69 36" stroke="#A9503F" strokeWidth="1" fill="none" /><path d="M50 50 Q56 34 66 16" stroke="#F1D590" strokeWidth="6" strokeLinecap="round" fill="none" /></>,
  passionflower: () => <>{stemL('M44 118 C38 96 56 84 50 56')}{stemL('M46 92 c14 -2 18 10 10 12 c-6 0 -5 -8 0 -8', 1.4)}<Leaf x={44} y={100} r={-160} l={28} w={9} /><Leaf x={51} y={78} r={-14} l={28} w={9} c="var(--leaf-2)" /><G x={50} y={44}>{ring(10, petal(31, 7), i => i % 2 ? '#EDE8F2' : '#DCD3E8')}{ring(36, 'M0 -7 V-21', 'none', 0, { stroke: '#7D67A8', strokeWidth: 1.3 })}{ring(36, 'M0 -7 V-12', 'none', 0, { stroke: '#4C3B70', strokeWidth: 1.6 })}<circle r="6" fill="#D9DDA9" />{ring(5, 'M0 -2 V-10', 'none', 0, { stroke: '#AEB56B', strokeWidth: 2.6, strokeLinecap: 'round' })}{ring(3, 'M0 0 V-8', 'none', 30, { stroke: '#6B3E5C', strokeWidth: 2.2, strokeLinecap: 'round' })}</G></>,
  ylang: () => <>{stemL('M20 26 C44 14 66 18 82 30')}<Leaf x={34} y={20} r={-28} l={24} w={8} /><Leaf x={62} y={18} r={-30} l={28} w={9} c="var(--leaf-2)" /><Leaf x={22} y={26} r={150} l={18} w={7} />{stemL('M50 18 Q52 28 50 36', 2)}<G x={50} y={38}>{[[-46, 44], [-26, 58], [-8, 64], [10, 62], [28, 56], [48, 42]].map(([r, l], i) => <path key={r} d={`M0 0 C-7 ${l * .3} 6 ${l * .6} -2 ${l} C9 ${l * .7} 6 ${l * .3} 0 0Z`} fill={i % 2 ? '#E8C95C' : '#D9B84A'} transform={`rotate(${r})`} />)}<circle r="4.5" fill="#A9A548" /></G></>,
  strelitzia: () => <>{stemL('M40 118 Q38 90 42 66', 4)}<Leaf x={40} y={112} r={-62} l={56} w={10} /><path d="M38 68 C54 58 76 58 96 64 C78 72 56 76 40 74Z" fill="#6C8973" /><path d="M46 63 C60 58 78 59 94 64" stroke="#C0604F" strokeWidth="2" fill="none" />{[[-52, 44], [-28, 50], [-8, 46]].map(([r, l]) => <path key={r} d={petal(l, 7)} transform={`translate(52 64) rotate(${r + 14})`} fill="#E79A4A" stroke="#CF7F33" strokeWidth=".5" />)}<path d="M54 64 C62 48 74 42 90 40 C80 50 70 60 56 66Z" fill="#5C6DA8" /></>,
  flamboyant: () => { const f = <>{ring(5, 'M0 0 C-2 -8 -13 -14 -10 -24 Q-5 -31 0 -28 Q5 -31 10 -24 C13 -14 2 -8 0 0Z', i => i ? (i % 2 ? '#D9583F' : '#E06A4B') : '#F8E6D0')}<path d="M-3 -12 l1 -9 M3 -12 l0 -9 M0 -10 v-13" stroke="#D9583F" strokeWidth="1.2" />{[-60, -30, 0, 30, 60].map(r => <path key={r} d="M0 0 Q2 8 0 17" stroke="#B83F30" strokeWidth="1.5" fill="none" transform={`rotate(${r})`} />)}</>; return <>{stemL('M50 118 Q48 88 50 66')}{[-1, 1].map(d => <g key={d}>{stemL(`M50 96 Q${50 + d * 20} 88 ${50 + d * 38} 92`, 1.6)}{Array.from({ length: 7 }, (_, i) => <g key={i}><Leaf x={50 + d * (9 + i * 4.6)} y={91.5 - (i < 4 ? i * .6 : 0)} r={-90} l={9} w={2.6} v={false} /><Leaf x={50 + d * (9 + i * 4.6)} y={91.5} r={90} l={9} w={2.6} v={false} c="var(--leaf-2)" /></g>)}</g>)}<G x={32} y={56} r={-22} s={.75}>{f}</G><G x={70} y={54} r={22} s={.75}>{f}</G><G x={51} y={36}>{f}</G></> },
  jacaranda: () => <>{stemL('M50 118 C48 80 54 50 50 12')}{[[50, 14, 0], [42, 26, -30], [60, 28, 28], [36, 42, -40], [66, 44, 38], [50, 40, 4], [32, 60, -48], [68, 62, 46], [50, 58, -8], [42, 74, -30], [60, 76, 28]].map(([x, y, r], i) => <G key={i} x={x} y={y} r={r} s={.8}><path d="M0 8 C-4 4 -5 -4 -9 -9 Q-4 -13 0 -9 Q4 -13 9 -9 C5 -4 4 4 0 8Z" fill={i % 2 ? '#A897CC' : '#8F7CBB'} /></G>)}<Leaf x={50} y={104} r={-28} l={30} w={6} /><Leaf x={50} y={104} r={-152} l={30} w={6} c="var(--leaf-2)" /></>,
}
export function Specimen({ id, state = 'open', size = 100 }: { id: string; state?: 'asleep' | 'open' | 'full'; size?: number }) {
  const H = HEADS[id]
  return <svg viewBox="0 0 100 122" width={size * .82} height={size} role="img" aria-label={state === 'asleep' ? 'A flower still sleeping' : FLOWERS[id].name}>
    {state === 'asleep' ? <g opacity=".55">{stemL('M50 114 Q48 92 50 72')}<Leaf x={50} y={98} r={-30} l={20} w={7} v={false} /><Leaf x={50} y={102} r={-150} l={20} w={7} v={false} /><path d="M50 76 C38 68 40 48 50 40 C60 48 62 68 50 76Z" fill="var(--leaf-2)" /><path d="M50 74 C46 64 47 52 50 44" stroke="var(--leaf-vein)" fill="none" /></g> : H()}
  </svg>
}
