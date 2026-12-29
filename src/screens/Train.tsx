import { BookOpen, CalendarClock, Clock, Dumbbell, Footprints, Home, MoonStar, Plus, Search, Trash2, Waves, Zap, History as Hist, ArrowUp, ArrowDown } from 'lucide-react'
import { useState } from 'react'
import { Line } from '../components/Charts'
import { ExerciseArt } from '../components/ExerciseArt'
import { Button, Card, Confirm, Empty, Field, go, back, Head, Num, Page, Row, Scale, SCALES, Seg, Sheet, Toggle } from '../components/ui'
import { addDays, fmt, isISO, relDay, short, today, weekday, weekDays, type ISO } from '../lib/date'
import { alternatives, EXERCISES, exercise } from '../lib/exercises'
import { swims } from '../lib/garden'
import { buildItems, doneFor, estimate, isTraining, MODES, plannedFor, progress, setAdvice, swimPlan, template, uid, type PlanEntry } from '../lib/programme'
import { advise, history, stepFor, topKg } from '../lib/progression'
import { logActivity, say, update, useStore, useToday } from '../lib/store'
import type { Item, State, SwimLog, WorkoutRecord } from '../lib/types'
import { record, start } from '../lib/workout'

const ICON: Record<string, React.ReactNode> = { express: <Zap size={19} />, gentle: <MoonStar size={19} />, home: <Home size={19} />, pool: <Waves size={19} />, walk: <Footprints size={19} /> }
export const targetText = (i: { kind: string; target: Item['target'] }) => {
  const t = i.target
  return t.mins ? `${t.mins} minutes` : `${t.sets} × ${t.reps ? `${t.reps} reps` : `${t.secs}${t.secsMax ? `–${t.secsMax}` : ''} sec`}${t.perSide ? ' each side' : ''}`
}
const kg = (n: number | null) => n == null ? '' : `${n} kg`

// ── Rescheduling ────────────────────────────────────────────────────────────
export function movePlan(p: PlanEntry, to: ISO | null) {
  update(s => { s.moves = s.moves.filter(m => m.from !== p.from); if (to !== p.from) s.moves.push({ id: uid(), template: p.template, from: p.from, to }) })
}
export function MoveSheet({ plan, onClose }: { plan: PlanEntry | null; onClose: () => void }) {
  const s = useStore(), now = today(), [custom, set] = useState('')
  const opts = plan ? Array.from({ length: 7 }, (_, i) => addDays(now, i)).filter(d => d !== plan.date && d >= s.settings.start) : []
  const pick = (d: ISO | null) => { const prev = s.moves; movePlan(plan!, d); say(d ? `Moved to ${relDay(d).toLowerCase().replace(/^(\w)/, c => d === now || d === addDays(now, 1) ? c : c.toUpperCase())}` : 'Let go. A fresh page.', () => update(x => { x.moves = prev })); onClose() }
  return <Sheet open={!!plan} onClose={onClose} title="Which day suits you?">{plan && <><p className="dim">{template(s, plan.template).title}. Your progress stays exactly as it is.</p><Card className="list">{opts.map(d => { const busy = plannedFor(s, d).find(x => isTraining(s, x.template)); return <Row key={d} title={relDay(d)} sub={busy ? `Already has ${template(s, busy.template).title}; you’d have two to choose from` : `${s.settings.time}${weekday(d) === 7 ? ' · check Sunday opening hours' : ''}`} onClick={() => pick(d)} /> })}</Card>
    <Field label="Or pick a date">{id => <div className="flex"><input id={id} type="date" value={custom} min={s.settings.start} onChange={e => set(e.target.value)} /><Button className="sm" disabled={!isISO(custom)} onClick={() => pick(custom)}>Move</Button></div>}</Field>
    {plan.moveId && <Button kind="soft" wide onClick={() => pick(plan.from)}>Put it back on {fmt(plan.from, { weekday: 'long' })}</Button>}
    <Button kind="ghost" wide onClick={() => pick(null)}>Let this one go</Button></>}</Sheet>
}

export default function Train() {
  const s = useStore(), date = useToday(), [move, setMove] = useState<PlanEntry | null>(null), [off, setOff] = useState(0)
  const base = date < s.settings.start && off === 0 ? s.settings.start : addDays(date, off * 7), days = weekDays(base)
  return <Page title="Train" sub="Follow the plan, or choose what today needs.">
    {s.active && <Card tone="peach"><div className="between"><div><h3>{s.active.title}</h3><p className="small dim">In progress, safely saved</p></div><Button className="sm" onClick={() => go('/workout')}>Resume</Button></div></Card>}
    <button className="hero" style={{ width: '100%' }} onClick={() => go('/train/session/express')}><span className="flex"><Zap size={30} strokeWidth={1.6} /><span className="grow"><h2 style={{ fontSize: '1.55rem' }}>I only have 20 minutes</h2><p className="small">Walk, leg press, pulldown, hip thrust, stretch.</p></span></span></button>
    <div className="scroll">{[...MODES.filter(m => m !== 'express'), 'walk'].map(m => <button key={m} className="chip" onClick={() => go('/train/session/' + m)}>{ICON[m]}{template(s, m).title}</button>)}{s.templates.map(t => <button key={t.id} className="chip" onClick={() => go('/train/session/' + t.id)}><Dumbbell size={18} />{t.title}</button>)}<button className="chip" onClick={() => go('/train/custom/new')}><Plus size={18} />My own session</button></div>
    <Head right={<div className="flex" style={{ gap: 0 }}><button className="icon" aria-label="Previous week" onClick={() => setOff(off - 1)}>‹</button><span className="small dim">{off === 0 ? base === date ? 'This week' : 'First week' : short(days[0])}</span><button className="icon" aria-label="Next week" onClick={() => setOff(off + 1)}>›</button></div>}>My week</Head>
    <Card className="list">{days.map(d => plannedFor(s, d).map(p => {
      const t = template(s, p.template), w = doneFor(s, p), before = d < s.settings.start && !p.moveId
      return before ? <Row key={d} title={<span className="dim">{fmt(d, { weekday: 'long' })}</span>} sub="Before your programme" /> : <Row key={d + p.from} onClick={() => go(w ? '/train/history/' + w.id : '/train/day/' + d)} title={t.title} sub={<>{d === date ? <b>Today</b> : fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })}{p.moveId && ` · moved from ${fmt(p.from, { weekday: 'long' })}`}</>} right={w ? <span className="tag">Done</span> : t.kind === 'training' ? <span className="dim small">{t.mins} min</span> : undefined} />
    }))}</Card>
    <Card className="list"><Row icon={<Waves size={19} />} title="Swimming companion" sub="Your pool plan, and a place for your lengths" onClick={() => go('/train/swim')} /><Row icon={<BookOpen size={19} />} title="Exercise library" sub="How to do it, and what to do instead" onClick={() => go('/train/library')} /><Row icon={<Hist size={19} />} title="Session history" sub={s.workouts.length ? `${s.workouts.length} so far` : 'Your sessions will collect here'} onClick={() => go('/train/history')} /><Row icon={<Plus size={19} />} title="Log something else" sub="A walk, a dance, a beach swim" onClick={() => go('/train/log')} /></Card>
    <MoveSheet plan={move} onClose={() => setMove(null)} />
  </Page>
}

export function DayPage({ d }: { d: ISO }) {
  const s = useStore(), [move, setMove] = useState<PlanEntry | null>(null), now = useToday()
  if (!isISO(d)) return <Page title="Day" up="/train"><Empty>That date isn’t valid.</Empty></Page>
  const acts = s.activities.filter(a => a.date === d), recs = s.workouts.filter(w => w.date === d)
  return <Page title={relDay(d, now)} sub={fmt(d)} up="/train">
    {plannedFor(s, d).filter(p => !doneFor(s, p) && (d >= s.settings.start || p.moveId)).map(p => { const t = template(s, p.template); return <Card key={p.from}><h2>{t.title}</h2><p className="dim">{t.focus}{t.kind === 'training' && ` · ${t.mins} minutes`}</p>
      {t.blocks.length > 0 && <ul className="dots">{t.blocks.map((b, i) => <li key={i}>{exercise(b.ex).name}<span className="dim">, {targetText({ kind: '', target: b.t })}</span></li>)}</ul>}
      {t.blocks.length > 0 && <Button onClick={() => go(`/train/session/${t.id}/${p.from}`)}>{d === now ? 'Start this session' : 'Do this one today'}</Button>}{t.kind !== 'rest' && <Button kind="soft" onClick={() => setMove(p)}><CalendarClock size={18} />Move to another day</Button>}</Card> })}
    {recs.map(r => <Card key={r.id} className="list"><Row title={r.title} sub={`${r.mins} minutes`} onClick={() => go('/train/history/' + r.id)} /></Card>)}
    {acts.length > 0 && <Card className="list">{acts.map(a => <Row key={a.id} title={a.type} sub={`${a.mins} minutes${a.km ? ` · ${a.km} km` : ''}`} />)}</Card>}
    <Button kind="ghost" onClick={() => go('/train/log/' + d)}>Log something for this day</Button>
    <MoveSheet plan={move} onClose={() => { setMove(null) }} />
  </Page>
}

// ── Before you start ────────────────────────────────────────────────────────
export function Preview({ id, from }: { id: string; from?: string }) {
  const s = useStore(), date = useToday(), t = template(s, id), adv = setAdvice(s, date)
  const [cap, setCap] = useState<'two' | 'full'>(adv.cap ? 'two' : 'full'), [shorten, setShort] = useState(false), [replace, setReplace] = useState(false)
  const items = buildItems(t, { cap: cap === 'two' ? 2 : null, shorten }), mins = Math.round(estimate(items) / 60)
  const canCap = t.blocks.some(b => b.t.sets > 2)
  const planned = isISO(from) ? from : null
  const begin = () => { start(id, planned, { cap: cap === 'two' ? 2 : null, shorten }); go('/workout') }
  if (!t.blocks.length) return <Page title={t.title} up="/train"><Empty>There’s nothing in this session yet.</Empty></Page>
  return <Page title={t.title} sub={t.line} up="/train">
    <p className="flex dim"><Clock size={18} />About {mins} minutes · {t.focus}</p>
    {mins > s.settings.duration + 2 && <div className="note">A little longer than your usual {s.settings.duration} minutes. {canCap && cap === 'full' ? 'Two sets each would fit nicely.' : 'You can finish early at any point.'}</div>}
    {canCap && <Card tone="sage"><p className="small">{adv.why}</p><Seg label="Number of sets" value={cap} onChange={setCap} options={[['two', 'Two sets each'], ['full', 'Full sets']]} /></Card>}
    {t.blocks.some(b => b.ex === 'swim') && t.blocks.length > 1 && <Card className="list"><Toggle label="Leave time to change" sub="Shortens the strength part so the swim still fits" on={shorten} onChange={setShort} /></Card>}
    <Button wide onClick={() => s.active ? setReplace(true) : begin()}>Start</Button>
    <Card className="list">{items.map(i => { const e = exercise(i.ex), a = i.kind === 'strength' ? advise(s, i.ex, date) : null; return <button key={i.key} className="row" onClick={() => go('/train/ex/' + i.ex)}><span className="thumb"><ExerciseArt id={i.ex} still /></span><span className="grow"><span className="rt">{e.name}</span><span className="rs">{targetText(i)}{a?.last != null && ` · last time ${kg(a.last)}`}</span></span></button> })}</Card>
    {id !== 'gentle' && isTraining(s, id) && <Button kind="ghost" onClick={() => go(`/train/session/gentle${planned ? '/' + planned : ''}`, true)}>Low on energy? Try the lighter version</Button>}
    <p className="small dim">Stop if you feel pain, dizziness or chest discomfort, and get medical advice.</p>
    <Sheet open={replace} onClose={() => setReplace(false)} title="You have a session in progress"><p>{s.active?.title} is saved where you left it.</p><Button wide onClick={() => go('/workout')}>Resume it</Button><Button kind="ghost" wide onClick={begin}>Replace it with this one</Button></Sheet>
  </Page>
}

// ── Library ─────────────────────────────────────────────────────────────────
export function Picker({ onPick, first = [], exclude }: { onPick: (id: string) => void; first?: string[]; exclude?: string }) {
  const [q, set] = useState(''), [eq, setEq] = useState<string>('All'), low = q.trim().toLowerCase()
  const list = EXERCISES.filter(e => e.id !== exclude && (eq === 'All' || e.equip === eq) && (!low || `${e.name} ${e.muscles.join(' ')} ${e.equip}`.toLowerCase().includes(low)))
  const row = (id: string) => <button key={id} className="row" onClick={() => onPick(id)}><span className="thumb"><ExerciseArt id={id} still /></span><span className="grow"><span className="rt">{exercise(id).name}</span><span className="rs">{exercise(id).equip} · {exercise(id).muscles.join(', ')}</span></span></button>
  return <>{first.length > 0 && !low && <><Head>Good alternatives</Head><Card className="list">{first.map(row)}</Card></>}
    <div style={{ position: 'relative' }}><Search size={18} style={{ position: 'absolute', left: 16, top: 16 }} className="dim" /><input type="search" aria-label="Search exercises" placeholder="Search by name or muscle" value={q} onChange={e => set(e.target.value)} style={{ paddingLeft: 44 }} /></div>
    <div className="scroll">{['All', 'Machine', 'Cable', 'Bodyweight', 'Band', 'Cardio', 'Pool'].map(e => <button key={e} className={`chip ${e === eq ? 'on' : ''}`} aria-pressed={e === eq} onClick={() => setEq(e)}>{e}</button>)}</div>
    {list.length ? <Card className="list">{list.map(e => row(e.id))}</Card> : <Empty>No matches. Try a muscle, such as “glutes”.</Empty>}</>
}
export const Library = () => <Page title="Exercise library" sub="Machines first, with calm alternatives when one is busy." up="/train"><Picker onPick={id => go('/train/ex/' + id)} /></Page>
export function Guide({ id }: { id: string }) {
  const e = exercise(id)
  return <><p className="flex wrap" style={{ gap: 6 }}>{e.muscles.map(m => <span key={m} className="tag">{m}</span>)}</p><div className="stack s"><h3>Set up</h3><ul className="dots">{e.setup.map(x => <li key={x}>{x}</li>)}</ul></div><div className="stack s"><h3>Technique</h3><ul className="dots">{e.how.map(x => <li key={x}>{x}</li>)}</ul></div><div className="stack s"><h3>Easy to get wrong</h3><ul className="dots x">{e.avoid.map(x => <li key={x}>{x}</li>)}</ul></div></>
}
export function ExercisePage({ id }: { id: string }) {
  const s = useStore(), e = exercise(id), h = history(s, id), alts = alternatives(id), adv = advise(s, id, today())
  const pts = h.map(x => ({ date: x.record.date, v: topKg(x.item) })).filter((x): x is { date: ISO; v: number } => x.v != null)
  return <Page title={e.name} up="/train/library"><ExerciseArt id={id} /><Guide id={id} />
    {e.kind === 'strength' && <><Head>My history</Head>{h.length ? <Card>{pts.length > 0 && <Line data={pts} unit="kg" name="Heaviest set" />}<table><thead><tr><th>Date</th><th>Sets</th><th>Reps</th><th>Resistance</th></tr></thead><tbody>{h.slice(-8).reverse().map(x => <tr key={x.record.id + x.item.key}><td>{short(x.record.date)}</td><td>{x.item.sets.length}</td><td>{x.item.sets.map(y => y.reps ?? '–').join(', ')}</td><td>{topKg(x.item) ?? '–'} kg</td></tr>)}</tbody></table><p className="small">{adv.text}</p></Card> : <Empty>Once you log a set, your resistance and reps will appear here.</Empty>}
      <Field label="Smallest weight step on this machine" hint="Used when Bloom suggests a small increase">{fid => <Num id={fid} value={stepFor(s, id)} min={.5} max={20} unit="kg" onChange={v => v && update(x => { x.steps[id] = v })} />}</Field></>}
    {alts.length > 0 && <><Head>If it’s busy</Head><Card className="list">{alts.map(a => <Row key={a.id} title={a.name} sub={a.equip} onClick={() => go('/train/ex/' + a.id)} />)}</Card></>}
  </Page>
}

// ── Custom sessions ─────────────────────────────────────────────────────────
export function Custom({ id }: { id: string }) {
  const s = useStore(), old = s.templates.find(t => t.id === id)
  const [title, setTitle] = useState(old?.title ?? ''), [blocks, set] = useState(old?.blocks ?? []), [add, setAdd] = useState(false), [del, setDel] = useState(false)
  const edit = (i: number, k: 'sets' | 'reps' | 'secs' | 'mins', v: number | null) => v && set(blocks.map((b, n) => n === i ? { ...b, target: { ...b.target, [k]: v } } : b))
  const shift = (i: number, d: number) => { const n = [...blocks], [x] = n.splice(i, 1); n.splice(i + d, 0, x); set(n) }
  const pick = (ex: string) => { const k = exercise(ex); set([...blocks, { ex, target: k.kind === 'cardio' ? { sets: 1, mins: 10 } : k.kind === 'swim' ? { sets: 1, mins: 15 } : k.kind === 'strength' ? { sets: 2, reps: 12, perSide: k.perSide } : { sets: 1, secs: 30, perSide: k.perSide } }]); setAdd(false) }
  const save = () => { const nid = old?.id ?? 'c' + uid(); update(x => { x.templates = [...x.templates.filter(t => t.id !== nid), { id: nid, title: title.trim() || 'My session', blocks }] }); say('Session saved'); go('/train/session/' + nid, true) }
  return <Page title={old ? 'Edit session' : 'My own session'} up="/train"><Field label="Name">{fid => <input id={fid} value={title} maxLength={40} placeholder="Slow Saturday" onChange={e => setTitle(e.target.value)} />}</Field>
    {blocks.map((b, i) => <Card key={i}><div className="between"><h3>{exercise(b.ex).name}</h3><div className="flex" style={{ gap: 0 }}><button className="icon" aria-label="Move up" disabled={!i} onClick={() => shift(i, -1)}><ArrowUp size={18} /></button><button className="icon" aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => shift(i, 1)}><ArrowDown size={18} /></button><button className="icon" aria-label={`Remove ${exercise(b.ex).name}`} onClick={() => set(blocks.filter((_, n) => n !== i))}><Trash2 size={18} /></button></div></div>
      {b.target.mins ? <Num label="Minutes" unit="minutes" value={b.target.mins} min={1} max={180} onChange={v => edit(i, 'mins', v)} /> : <div className="two"><Num label="Sets" unit="sets" min={1} max={10} value={b.target.sets} onChange={v => edit(i, 'sets', v)} />{b.target.reps ? <Num label="Reps" unit="reps" min={1} max={50} value={b.target.reps} onChange={v => edit(i, 'reps', v)} /> : <Num label="Seconds" unit="sec" min={5} max={600} value={b.target.secs ?? 30} onChange={v => edit(i, 'secs', v)} />}</div>}</Card>)}
    <Button kind="soft" wide onClick={() => setAdd(true)}><Plus size={18} />Add an exercise</Button><Button wide disabled={!blocks.length} onClick={save}>Save session</Button>
    {old && <Button kind="ghost" onClick={() => setDel(true)}>Delete this session</Button>}
    <Sheet open={add} onClose={() => setAdd(false)} title="Add an exercise"><Picker onPick={pick} /></Sheet>
    <Confirm open={del} title="Delete this session?" text="Workouts you’ve already logged with it stay in your history." yes="Delete session" onNo={() => setDel(false)} onYes={() => { update(x => { x.templates = x.templates.filter(t => t.id !== id); for (const k of Object.keys(x.settings.schedule)) if (x.settings.schedule[+k] === id) x.settings.schedule[+k] = 'rest'; x.moves = x.moves.filter(m => m.template !== id) }); go('/train', true) }} />
  </Page>
}

// ── History ─────────────────────────────────────────────────────────────────
export function HistoryPage() {
  const s = useStore(), all = [...s.workouts.map(w => ({ k: w.id, d: w.date, at: w.startedAt, t: w.title, sub: `${w.mins} min`, go: '/train/history/' + w.id })), ...s.activities.map(a => ({ k: a.id, d: a.date, at: 0, t: a.type, sub: `${a.mins} min${a.km ? ` · ${a.km} km` : ''}`, go: '' }))].sort((a, b) => b.d.localeCompare(a.d) || b.at - a.at)
  const [del, setDel] = useState<string | null>(null)
  return <Page title="Session history" up="/train">{all.length ? <Card className="list">{all.map(x => <Row key={x.k} title={x.t} sub={`${fmt(x.d, { weekday: 'long', day: 'numeric', month: 'short' })} · ${x.sub}`} onClick={x.go ? () => go(x.go) : undefined} right={x.go ? undefined : <button className="icon" aria-label={`Delete ${x.t}`} onClick={() => setDel(x.k)}><Trash2 size={18} className="dim" /></button>} />)}</Card> : <Empty>Your sessions will collect here, short ones included.</Empty>}
    <Confirm open={!!del} title="Delete this entry?" text="Your Bloom Points stay with you." yes="Delete entry" onNo={() => setDel(null)} onYes={() => { update(x => { x.activities = x.activities.filter(a => a.id !== del) }); setDel(null) }} /></Page>
}
export function RecordItems({ r }: { r: WorkoutRecord }) {
  return <Card className="list">{r.items.map(i => <Row key={i.key} title={exercise(i.ex).name} sub={<>{i.sub && `In place of ${exercise(i.sub).name.toLowerCase()} · `}{i.sets.length ? i.sets.map(x => x.secs != null ? `${x.secs}s` : `${x.kg != null ? `${x.kg} kg × ` : ''}${x.reps ?? '–'}`).join(', ') : i.cardio ? `${i.cardio.mins} min${i.cardio.speed ? ` · ${i.cardio.speed} km/h` : ''}${i.cardio.incline ? ` · ${i.cardio.incline}%` : ''}${i.cardio.km ? ` · ${i.cardio.km} km` : ''}` : i.swim ? swimText(i.swim) : i.hurt ? 'Stopped, because it hurt' : 'Skipped'}</>} />)}</Card>
}
export function RecordPage({ id }: { id: string }) {
  const s = useStore(), r = s.workouts.find(w => w.id === id), [del, setDel] = useState(false)
  if (!r) return <Page title="Session" up="/train/history"><Empty>This session is no longer here.</Empty></Page>
  const patch = (fn: (w: WorkoutRecord) => void) => update(x => fn(x.workouts.find(w => w.id === id)!))
  return <Page title={r.title} sub={`${fmt(r.date)} · ${r.mins} minutes`} up="/train/history">{r.items.length > 0 && <RecordItems r={r} />}<Scale id="feel" value={r.feel} onChange={v => patch(w => { w.feel = v })} /><Field label="Notes">{fid => <textarea id={fid} value={r.note} onChange={e => patch(w => { w.note = e.target.value })} />}</Field><Button kind="ghost" onClick={() => setDel(true)}>Delete this session</Button>
    <Confirm open={del} title="Delete this session?" text="Its sets leave your history and charts. Points and achievements stay with you." yes="Delete session" onNo={() => setDel(false)} onYes={() => { update(x => { x.workouts = x.workouts.filter(w => w.id !== id) }); go('/train/history', true) }} /></Page>
}
export function LogPage({ d }: { d?: string }) {
  const [type, setType] = useState('Walk'), [date, setDate] = useState(isISO(d) ? d : today()), [mins, setMins] = useState<number | null>(30), [km, setKm] = useState<number | null>(null), [note, setNote] = useState(''), [sw, setSw] = useState(false)
  const save = () => {
    if (type === 'Gym session') update(s => record(s, { id: uid(), template: 'logged', title: 'Gym session', date, planned: null, startedAt: Date.parse(date + 'T10:00:00Z'), mins: mins!, items: [], early: false, feel: null, note }))
    else logActivity({ date, type, mins: mins!, km, note })
    say('Logged. Nice one.'); back('/train')
  }
  return <Page title="Log something" up="/train"><Seg wrap label="Type" value={type} onChange={t => t === 'Swim' ? setSw(true) : setType(t)} options={['Walk', 'Swim', 'Run', 'Dancing', 'Stretching or yoga', 'Gym session', 'Something else'].map(x => [x, x])} />
    <div className="two"><Field label="Date">{id => <input id={id} type="date" max={today()} value={date} onChange={e => isISO(e.target.value) && setDate(e.target.value)} />}</Field><Field label="Time">{id => <Num id={id} value={mins} min={1} max={600} unit="min" onChange={setMins} />}</Field></div>
    {['Walk', 'Run'].includes(type) && <Field label="Distance, if you know it">{id => <Num id={id} value={km} max={100} unit="km" onChange={setKm} />}</Field>}<Field label="Note">{id => <textarea id={id} value={note} placeholder="Where, who with, how it felt" onChange={e => setNote(e.target.value)} />}</Field><Button wide disabled={!mins} onClick={save}>Save</Button>
    <Sheet open={sw} onClose={() => setSw(false)} title="Log a swim"><SwimForm mins={15} onSave={x => { saveSwim(x, date); setSw(false); back('/train') }} /></Sheet></Page>
}

// ── Swimming ────────────────────────────────────────────────────────────────
export const swimText = (x: SwimLog) => [`${x.mins} min`, x.laps && `${x.laps} laps`, x.km && `${Math.round(x.km * 1000)} m`, x.stroke, x.continuous && `${x.continuous} min non-stop`].filter(Boolean).join(' · ')
export function saveSwim(x: SwimLog, date: ISO) {
  update(s => {
    const key = uid(), started = date === today() ? Date.now() - x.mins * 6e4 : Date.parse(date + 'T10:00:00Z')
    record(s, { id: uid(), template: 'pool', title: 'Swim', date, planned: null, startedAt: started, mins: Math.round(x.mins), early: false, feel: null, note: '', items: [{ key, ex: 'swim', kind: 'swim', target: { sets: 1, mins: 15 }, sets: [], done: true, skipped: false, swim: x }] })
  })
  say('Swim logged')
}
export function SwimForm({ mins, onSave }: { mins: number; onSave: (s: SwimLog) => void }) {
  const s = useStore(), prev = swims(s).at(-1)
  const [v, set] = useState<SwimLog>({ mins, laps: null, pool: prev?.pool ?? 25, km: null, stroke: prev?.stroke ?? 'Front crawl', effort: null, continuous: null }), [own, setOwn] = useState(false)
  const p = (x: Partial<SwimLog>) => set(o => { const n = { ...o, ...x }; if (!own && !('km' in x)) n.km = n.laps && n.pool ? n.laps * n.pool / 1000 : null; return n })
  return <><div className="two"><Field label="Time in the water">{id => <Num id={id} unit="min" min={1} max={300} value={v.mins} onChange={x => p({ mins: x ?? 0 })} />}</Field><Field label="Longest non-stop">{id => <Num id={id} unit="min" min={0} max={300} value={v.continuous} onChange={x => p({ continuous: x })} />}</Field><Field label="Laps" hint="One lap = one length">{id => <Num id={id} max={400} value={v.laps} onChange={x => p({ laps: x })} />}</Field><Field label="Pool length">{id => <Num id={id} unit="m" min={5} max={100} value={v.pool} onChange={x => p({ pool: x })} />}</Field></div>
    <Field label="Distance" hint={own ? undefined : 'Worked out from your laps, or type your own'}>{id => <Num id={id} unit="m" max={20000} value={v.km == null ? null : Math.round(v.km * 1000)} onChange={x => { setOwn(x != null); p({ km: x == null ? null : x / 1000 }) }} />}</Field>
    <Seg wrap label="Stroke" value={v.stroke} onChange={x => p({ stroke: x })} options={['Front crawl', 'Breaststroke', 'Backstroke', 'Mixed'].map(x => [x, x])} /><Scale id="effort" value={v.effort == null ? null : v.effort / 2} onChange={x => p({ effort: x == null ? null : x * 2 })} /><Button wide disabled={!v.mins} onClick={() => onSave(v)}>Save swim</Button></>
}
export function SwimSteps({ s, date }: { s: State; date: ISO }) {
  const plan = swimPlan(progress(s.settings.start, date))
  return <ol className="swimplan" aria-label={plan.name}>{plan.steps.map((x, i) => <li key={i} className={x.hard ? 'hard' : ''}><b>{x.repeat ? `${x.repeat}×` : x.mins}<small>{x.repeat ? `${x.mins} min` : 'min'}</small></b><span>{x.label}</span></li>)}</ol>
}
export function SwimPage() {
  const s = useStore(), date = useToday(), plan = swimPlan(progress(s.settings.start, date)), all = swims(s), [open, set] = useState(false), cont = all.filter(x => x.continuous).map(x => ({ date: x.date, v: x.continuous! }))
  return <Page title={plan.name} sub={`${plan.total} minutes. Read it once, put your phone away, and swim.`} up="/train"><SwimSteps s={s} date={date} /><Button wide onClick={() => set(true)}>Log a swim</Button>
    <Head>My swims</Head>{all.length ? <Card>{cont.length > 0 && <><h3>Longest non-stop swim</h3><Line data={cont} unit="min" name="Longest non-stop swim" /></>}<div className="list">{[...all].reverse().slice(0, 10).map((x, i) => <Row key={i} title={fmt(x.date, { weekday: 'long', day: 'numeric', month: 'short' })} sub={swimText(x) + (x.effort ? ` · ${SCALES.effort.words[x.effort / 2 - 1].toLowerCase()}` : '')} />)}</div></Card> : <Empty>Your swims will appear here, along with your longest non-stop stretch.</Empty>}
    <Sheet open={open} onClose={() => set(false)} title="Log a swim"><SwimForm mins={plan.total} onSave={x => { saveSwim(x, date); set(false) }} /></Sheet></Page>
}
