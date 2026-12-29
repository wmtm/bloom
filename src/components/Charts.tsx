import { useId, useRef, useState } from 'react'
import { diffDays, short, type ISO } from '../lib/date'

export interface Pt { date: ISO; v: number; label?: string }
const nice = (lo: number, hi: number) => {
  if (lo === hi) { lo -= 1; hi += 1 }
  const raw = (hi - lo) / 3, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].find(k => k * m >= raw)! * m
  const a = Math.floor(lo / s) * s, out: number[] = []
  for (let x = a; x < hi + s - 1e-9; x += s) out.push(Math.round(x * 100) / 100)
  return out
}
const f = (n: number) => String(Math.round(n * 100) / 100)
function Table({ rows, unit, name }: { rows: Pt[]; unit: string; name: string }) {
  return <details className="tbl"><summary>See as a table</summary><table><thead><tr><th>Date</th><th>{name}{unit && ` (${unit})`}</th></tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td>{r.label ?? short(r.date)}</td><td>{f(r.v)}</td></tr>)}</tbody></table></details>
}
function useScrub(n: number, xs: number[]) {
  const ref = useRef<SVGSVGElement>(null), [at, set] = useState<number | null>(null)
  const move = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 320; let b = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[b] - x)) b = i }); set(b) }
  return { ref, at, bind: { onPointerMove: move, onPointerDown: move, onPointerLeave: () => set(null), tabIndex: 0, onBlur: () => set(null), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set(i => Math.max(0, Math.min(n - 1, (i ?? (e.key === 'ArrowRight' ? -1 : n)) + (e.key === 'ArrowRight' ? 1 : -1)))) } } } }
}
const Tip = ({ x, top, a, b }: { x: number; top: number; a: string; b: string }) => { const w = Math.max(a.length * 6.4, b.length * 7.4) + 18, l = Math.max(2, Math.min(318 - w, x - w / 2)); return <g pointerEvents="none"><rect x={l} y={top} width={w} height="34" rx="8" className="ctip" /><text x={l + w / 2} y={top + 14} className="ct1">{a}</text><text x={l + w / 2} y={top + 27.5} className="ct2">{b}</text></g> }

export function Line({ data, unit, name }: { data: Pt[]; unit: string; name: string }) {
  const id = useId(), W = 320, H = 168, L = 34, R = 14, T = 38, B = 24
  const ticks = nice(Math.min(...data.map(d => d.v)), Math.max(...data.map(d => d.v))), lo = ticks[0], hi = ticks.at(-1)!
  const span = Math.max(1, diffDays(data[0].date, data.at(-1)!.date))
  const xs = data.map((d, i) => data.length === 1 ? (L + W - R) / 2 : L + (span === 1 && data.length > 2 ? i / (data.length - 1) : diffDays(data[0].date, d.date) / span) * (W - L - R)), y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B)
  const { ref, at, bind } = useScrub(data.length, xs)
  const p = data.map((d, i) => `${i ? 'L' : 'M'}${xs[i].toFixed(1)} ${y(d.v).toFixed(1)}`).join(''), last = data.length - 1
  return <figure className="chart"><svg ref={ref} viewBox={`0 0 ${W} ${H}`} {...bind} role="img" aria-label={`${name}: ${data.length} entries, latest ${f(data[last].v)} ${unit}. Use the arrow keys to read values.`}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--series)" stopOpacity=".18" /><stop offset="1" stopColor="var(--series)" stopOpacity="0" /></linearGradient></defs>
    {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 7} y={y(t) + 3.5} className="ax end">{f(t)}</text></g>)}
    {data.length > 1 && <><path d={`${p}L${xs[last]} ${H - B}L${xs[0]} ${H - B}Z`} fill={`url(#${id})`} /><path d={p} className="sline" /></>}
    {data.map((_, i) => (data.length < 14 || i === last || i === at) && <circle key={i} cx={xs[i]} cy={y(data[i].v)} r={i === at ? 5.5 : 4} className="spt" />)}
    <text x={xs[0]} y={H - 7} className={`ax ${data.length > 1 ? '' : 'mid'}`}>{short(data[0].date)}</text>{data.length > 1 && <text x={W - R} y={H - 7} className="ax end">{short(data[last].date)}</text>}
    {at == null ? <text x={Math.min(xs[last], W - R)} y={y(data[last].v) - 11} className="dl" textAnchor={data.length > 1 ? 'end' : 'middle'}>{f(data[last].v)} {unit}</text> : <><line x1={xs[at]} x2={xs[at]} y1={T} y2={H - B} className="cross" /><Tip x={xs[at]} top={0} a={data[at].label ?? short(data[at].date)} b={`${f(data[at].v)} ${unit}`} /></>}
  </svg><Table rows={data} unit={unit} name={name} /></figure>
}
export function Bars({ data, unit, name, target }: { data: Pt[]; unit: string; name: string; target?: number }) {
  const W = 320, H = 150, L = 28, R = 6, T = 38, B = 22, ticks = nice(0, Math.max(target ?? 0, ...data.map(d => d.v), 1)), hi = ticks.at(-1)!
  const s = (W - L - R) / data.length, w = Math.min(24, s - 4), xs = data.map((_, i) => L + s * (i + .5)), y = (v: number) => T + (1 - v / hi) * (H - T - B)
  const { ref, at, bind } = useScrub(data.length, xs)
  return <figure className="chart"><svg ref={ref} viewBox={`0 0 ${W} ${H}`} {...bind} role="img" aria-label={`${name}, by week. Use the arrow keys to read values.`}>
    {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 6} y={y(t) + 3.5} className="ax end">{f(t)}</text></g>)}
    {data.map((d, i) => { const h = H - B - y(d.v), r = Math.min(4, h); return h > 0 && <path key={i} d={`M${xs[i] - w / 2} ${H - B} v${-(h - r)} q0 ${-r} ${r} ${-r} h${w - 2 * r} q${r} 0 ${r} ${r} v${h - r}z`} className="sbar" opacity={at == null || at === i ? 1 : .45} /> })}
    <text x={xs[0]} y={H - 6} className="ax mid">{data[0].label ?? short(data[0].date)}</text>{data.length > 1 && <text x={xs.at(-1)} y={H - 6} className="ax mid">{data.at(-1)!.label ?? short(data.at(-1)!.date)}</text>}
    {at != null && <Tip x={xs[at]} top={0} a={data[at].label ? `${data[at].label} · ${short(data[at].date)}` : short(data[at].date)} b={`${f(data[at].v)} ${unit}`} />}
  </svg><Table rows={data} unit={unit} name={name} /></figure>
}
