import { ChevronLeft, Minus, Plus, X, Check as Tick, ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'

// ── Tiny hash router ────────────────────────────────────────────────────────
const path = () => decodeURI(location.hash.slice(1) || '/')
export const useRoute = () => { const p = useSyncExternalStore(cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb) }, path); return p.split('/').filter(Boolean) }
let depth = 0
export const go = (p: string, replace = false) => { if (replace) location.replace('#' + p); else { depth++; location.hash = p } }
export const back = (fallback: string) => { if (depth > 0) { depth--; history.back() } else go(fallback, true) }

type Btn = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'soft' | 'ghost' | 'light' | 'danger'; wide?: boolean }
export const Button = ({ kind = 'primary', wide, className = '', ...p }: Btn) => <button type="button" {...p} className={`btn ${kind} ${wide ? 'wide' : ''} ${className}`} />
export const Card = ({ children, className = '', tone }: { children: ReactNode; className?: string; tone?: 'sage' | 'lilac' | 'peach' | 'plain' }) => <section className={`card ${tone ?? ''} ${className}`}>{children}</section>
export const Page = ({ title, sub, up, right, children }: { title: string; sub?: ReactNode; up?: string; right?: ReactNode; children: ReactNode }) => {
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = `${title} · Bloom`; scrollTo(0, 0); h.current?.focus({ preventScroll: true }) }, [title])
  return <div className="page"><header className="ptop">{up && <button className="icon" aria-label="Back" onClick={() => back(up)}><ChevronLeft /></button>}<div className="grow" />{right}</header><h1 ref={h} tabIndex={-1}>{title}</h1>{sub && <p className="lede">{sub}</p>}{children}</div>
}
export const Head = ({ children, right }: { children: ReactNode; right?: ReactNode }) => <div className="shead"><h2>{children}</h2>{right}</div>
export const Row = ({ icon, title, sub, onClick, right }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; onClick?: () => void; right?: ReactNode }) => {
  const inner = <>{icon && <span className="ricon">{icon}</span>}<span className="grow"><span className="rt">{title}</span>{sub && <span className="rs">{sub}</span>}</span>{right ?? (onClick && <ChevronRight size={18} className="dim" />)}</>
  return onClick ? <button type="button" className="row" onClick={onClick}>{inner}</button> : <div className="row">{inner}</div>
}
export function Check({ on, onChange, children, sub }: { on: boolean; onChange: () => void; children: ReactNode; sub?: ReactNode }) {
  return <button type="button" role="checkbox" aria-checked={on} className={`check ${on ? 'on' : ''}`} onClick={onChange}><span className="box">{on && <Tick size={16} strokeWidth={3} />}</span><span className="grow">{children}{sub && <span className="rs">{sub}</span>}</span></button>
}
export function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: ReactNode }) {
  return <button type="button" role="switch" aria-checked={on} className="row toggle" onClick={() => onChange(!on)}><span className="grow"><span className="rt">{label}</span>{sub && <span className="rs">{sub}</span>}</span><span className={`sw ${on ? 'on' : ''}`}><i /></span></button>
}
export function Seg<T extends string | number>({ value, options, onChange, label, wrap }: { value: T | null; options: [T, string][]; onChange: (v: T) => void; label: string; wrap?: boolean }) {
  return <div role="radiogroup" aria-label={label} className={wrap ? 'chips' : 'seg'}>{options.map(([v, n]) => <button type="button" key={v} role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{n}</button>)}</div>
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}{hint && <small>{hint}</small>}</div>
}
const parse = (t: string): number | null => { const n = Number(t.replace(',', '.')); return t.trim() === '' || !Number.isFinite(n) ? null : n }
/** Numeric text field that accepts a comma or a point and never invents a value. */
export function Num({ id, value, onChange, unit, min = 0, max = 9999, label }: { id?: string; value: number | null; onChange: (n: number | null) => void; unit?: string; min?: number; max?: number; label?: string }) {
  const [t, set] = useState(value == null ? '' : String(value)), mine = useRef(value)
  useEffect(() => { if (value !== mine.current) { set(value == null ? '' : String(value)); mine.current = value } }, [value])
  const n = parse(t), bad = t.trim() !== '' && (n == null || n < min || n > max)
  const emit = (v: string) => { set(v); const x = parse(v); const ok = x == null || (x >= min && x <= max); const r = ok ? x : null; mine.current = r; onChange(r) }
  return <span className={`num ${bad ? 'bad' : ''}`}><input id={id} aria-label={label} aria-invalid={bad} inputMode="decimal" autoComplete="off" value={t} onChange={e => emit(e.target.value)} />{unit && <span>{unit}</span>}{bad && <em role="alert">Between {min} and {max}</em>}</span>
}
export function Stepper({ value, onChange, step, unit, label, min = 0, max = 999 }: { value: number | null; onChange: (n: number | null) => void; step: number; unit: string; label: string; min?: number; max?: number }) {
  const bump = (d: number) => onChange(Math.min(max, Math.max(min, Math.round(((value ?? (d > 0 ? min : step)) + d * step) * 100) / 100)))
  return <div className="stepper"><button type="button" aria-label={`Less ${label}`} onClick={() => bump(-1)}><Minus size={20} /></button><div><Num value={value} onChange={onChange} label={label} min={min} max={max} /><span>{unit}</span></div><button type="button" aria-label={`More ${label}`} onClick={() => bump(1)}><Plus size={20} /></button></div>
}
export const SCALES: Record<string, { name: string; words: string[] }> = {
  energy: { name: 'Energy', words: ['Flat', 'Low', 'Steady', 'Good', 'Radiant'] }, mood: { name: 'Mood', words: ['Heavy', 'Low', 'Okay', 'Good', 'Bright'] },
  stress: { name: 'Stress', words: ['Calm', 'Light', 'Some', 'High', 'Very high'] }, hunger: { name: 'Hunger and cravings', words: ['Quiet', 'Mild', 'Usual', 'Strong', 'Very strong'] },
  sleep: { name: 'Sleep quality', words: ['Poor', 'Broken', 'Fair', 'Good', 'Deep'] }, soreness: { name: 'Muscle soreness', words: ['None', 'A little', 'Some', 'Sore', 'Very sore'] },
  appetite: { name: 'Appetite', words: ['Very low', 'Low', 'Usual', 'Strong', 'Very strong'] }, cravings: { name: 'Cravings', words: ['None', 'Mild', 'Some', 'Strong', 'Very strong'] },
  bloating: { name: 'Bloating', words: ['None', 'A little', 'Some', 'A lot', 'Uncomfortable'] }, clothes: { name: 'How clothes fit', words: ['Snug', 'A bit snug', 'As usual', 'A bit looser', 'Lovely'] },
  effort: { name: 'Effort', words: ['Very easy', 'Easy', 'Moderate', 'Hard', 'Very hard'] }, feel: { name: 'How did it feel?', words: ['Tough', 'Tiring', 'Fine', 'Good', 'Great'] },
}
/** Five sprouts of growing height. Tap the same one again to clear it. */
export function Scale({ id, value, onChange, name }: { id: string; value: number | null | undefined; onChange: (n: number | null) => void; name?: string }) {
  const s = SCALES[id]
  return <div className="scale" role="group" aria-label={name ?? s.name}><div className="sl"><span>{name ?? s.name}</span><b>{value ? s.words[value - 1] : ''}</b></div><div className="sprouts">{s.words.map((w, i) => {
    const h = 5 + i * 4.6, on = value === i + 1
    return <button type="button" key={w} aria-pressed={on} aria-label={w} className={on ? 'on' : ''} onClick={() => onChange(on ? null : i + 1)}><svg viewBox="0 0 40 40" width="34"><path d={`M20 34 V${34 - h}`} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d={`M20 ${34 - h + 1} C${20 - 5 - i} ${34 - h - 1} ${20 - 6 - i} ${34 - h - 7} ${20 - 6 - i} ${34 - h - 7} C${20 - 1} ${34 - h - 7} 20 ${34 - h - 3} 20 ${34 - h + 1}Z M20 ${34 - h + 1} C${20 + 5 + i} ${34 - h - 1} ${20 + 6 + i} ${34 - h - 7} ${20 + 6 + i} ${34 - h - 7} C${20 + 1} ${34 - h - 7} 20 ${34 - h - 3} 20 ${34 - h + 1}Z`} fill="currentColor" /></svg></button> })}</div></div>
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), id = useId()
  useEffect(() => { const d = r.current; if (!d) return; if (open && !d.open) { d.showModal(); d.querySelector('.sbody')?.scrollTo(0, 0) } if (!open && d.open) d.close() }, [open])
  return <dialog ref={r} className="sheet" aria-labelledby={id} onCancel={e => { if (e.target === r.current) { e.preventDefault(); onClose() } }} onClick={e => { if (e.target === r.current) onClose() }}>{open && <div className="sin"><div className="stop"><h2 id={id}>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={onClose}><X /></button></div><div className="sbody">{children}</div></div>}</dialog>
}
export function Confirm({ open, title, text, yes, no = 'Keep it', onYes, onNo }: { open: boolean; title: string; text: string; yes: string; no?: string; onYes: () => void; onNo: () => void }) {
  return <Sheet open={open} onClose={onNo} title={title}><p>{text}</p><div className="stack"><Button kind="danger" wide onClick={onYes}>{yes}</Button><Button kind="ghost" wide onClick={onNo}>{no}</Button></div></Sheet>
}
export const Bar = ({ v, label }: { v: number; label: string }) => <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(Math.min(1, v) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(1, v) * 100}%` }} /></div>
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>
export function useNow(ms: number, on = true) {
  const [n, set] = useState(Date.now)
  useEffect(() => { if (!on) return; set(Date.now()); const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t) }, [ms, on])
  return n
}
