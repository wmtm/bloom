import { ArrowLeft, ArrowRight, ArrowLeftRight, Check as Tick, ChevronDown, Pause, Play, Plus, SkipForward, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ExerciseArt } from '../components/ExerciseArt'
import { Button, Card, Confirm, Field, go, Num, Scale, Sheet, Stepper, useNow } from '../components/ui'
import { mmss } from '../lib/date'
import { alternatives, exercise } from '../lib/exercises'
import { estimate } from '../lib/programme'
import { advise, stepFor } from '../lib/progression'
import { get, say, useStore } from '../lib/store'
import type { Item, Rir, WorkoutRecord } from '../lib/types'
import * as W from '../lib/workout'
import { Guide, Picker, RecordItems, SwimForm, SwimSteps, targetText } from './Train'

let ctx: AudioContext | null = null
/** iPhone only allows sound after a tap, so the first tap in a session prepares it. */
const primeSound = () => { try { ctx ??= new AudioContext(); void ctx.resume() } catch { /* no audio */ } }
function signal() {
  const { sound, vibrate } = get().settings
  if (vibrate) navigator.vibrate?.([120, 80, 120])
  if (!sound || !ctx) return
  [523, 784].forEach((f, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * .18; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + .75) })
}
const RIR: [Rir, string, string][] = [[4, 'Easy', '4 or more left'], [3, 'Just right', '2–3 left, good form'], [1, 'Hard', '1 left'], [0, 'Too much', 'None left']]

function Rate({ it, n }: { it: Item; n: number }) {
  return <div className="stack s" style={{ width: '100%' }}><span className="small">How many more could you have done?</span><div className="chips" role="radiogroup" aria-label="Difficulty">{RIR.map(([v, a, b]) => <button key={v} role="radio" aria-checked={it.sets[n]?.rir === v} className={it.sets[n]?.rir === v ? 'on' : ''} onClick={() => W.rate(it.key, n, v)}><span>{a}<span style={{ display: 'block', fontSize: '.78rem', fontWeight: 400, opacity: .85 }}>{b}</span></span></button>)}</div></div>
}
function Rest() {
  const s = useStore(), a = s.active!, r = a.rest!, now = useNow(250), left = (r.endsAt - now) / 1000, over = left <= 0, rung = useRef(left <= 0), it = a.items.find(i => i.key === r.item)
  useEffect(() => { if (over && !rung.current) { rung.current = true; signal() } if (!over) rung.current = false }, [over])
  const C = 2 * Math.PI * 76
  return <section className="rest" aria-label="Rest timer"><div className="ring"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="76" fill="none" stroke="#ffffff26" strokeWidth="8" /><circle cx="85" cy="85" r="76" fill="none" stroke="#E8BBA6" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, left) / r.total)} /></svg><b role="timer">{over ? <Tick size={54} strokeWidth={1.5} /> : mmss(Math.ceil(left))}</b></div>
    <p className="vh" aria-live="assertive">{over ? 'Rest finished' : ''}</p>
    <div className="chips" role="radiogroup" aria-label="Rest length">{[45, 60, 75, 90].map(x => <button key={x} role="radio" aria-checked={s.settings.rest === x} className={s.settings.rest === x ? 'on' : ''} onClick={() => W.setRest(x)}>{x}s</button>)}<button onClick={() => W.extendRest(15)}>+15</button></div>
    {it?.kind === 'strength' && <Rate it={it} n={it.sets.length - 1} />}
    <Button kind="light" wide onClick={() => { primeSound(); W.endRest() }}>{over ? it?.done ? 'Next exercise' : 'Next set' : 'Skip rest'}</Button></section>
}
function Timed({ it, goal, count }: { it: Item; goal: number; count: 'up' | 'down' }) {
  const now = useNow(250, !!it.timer?.startedAt), t = W.timerSecs(it, now), hit = t >= goal, was = useRef(hit)
  useEffect(() => { if (hit && !was.current && it.timer?.startedAt) signal(); was.current = hit }, [hit])
  return <div className="stack" style={{ alignItems: 'center' }}><div className="clock" role="timer">{count === 'down' && !hit ? mmss(goal - t) : mmss(t)}</div>{hit && <p className="it">That’s your {goal >= 60 ? `${Math.round(goal / 60)} minutes` : `${goal} seconds`}. Stop here, or enjoy a little more.</p>}<Button kind="soft" onClick={() => { primeSound(); W.toggleTimer(it.key) }}>{it.timer?.startedAt ? <><Pause size={18} />Pause timer</> : <><Play size={18} />{t > 0 ? 'Continue timer' : 'Start timer'}</>}</Button></div>
}
function Strength({ it }: { it: Item }) {
  const s = useStore(), adv = advise(s, it.ex, s.active!.date), lastSet = it.sets.at(-1), body = ['Bodyweight', 'Band'].includes(exercise(it.ex).equip)
  const d = it.draft ?? { kg: lastSet ? lastSet.kg : adv.last, reps: it.target.reps ?? 12 }, n = Math.min(it.sets.length + 1, it.target.sets), set = (x: Partial<typeof d>) => W.setDraft(it.key, { ...d, ...x })
  const alt = adv.kg != null && adv.kg !== adv.last && (adv.kind === 'up' || adv.kind === 'down')
  return <><div className="between"><h2 style={{ fontSize: '1.6rem' }}>{it.done ? 'All sets done' : `Set ${n} of ${it.target.sets}`}</h2><span className="dim small">{adv.last != null && !body ? <>Previous: <b className="num-t">{adv.last} kg</b></> : body ? 'Body weight' : 'First time'}</span></div>
    {!it.sets.length && !body && <div className="note sage"><p>{adv.text}</p>{alt && <Button kind="soft" className="sm mt" onClick={() => set({ kg: d.kg === adv.kg ? adv.last : adv.kg })}>{d.kg === adv.kg ? `Go back to ${adv.last} kg` : `Use ${adv.kg} kg today`}</Button>}</div>}
    <div className={body ? '' : 'two steps'}>{!body && <Stepper label="resistance" unit="kg" step={stepFor(s, it.ex)} value={d.kg} onChange={kg => set({ kg })} />}<Stepper label="reps" unit={it.target.perSide ? 'reps each side' : 'reps'} step={1} min={0} max={100} value={d.reps} onChange={reps => set({ reps })} /></div>
    <Button wide disabled={!d.reps} onClick={() => { primeSound(); W.completeSet(it.key, body ? { reps: d.reps } : d) }}>{it.done ? 'Log an extra set' : 'Complete set'}</Button></>
}
function Hold({ it }: { it: Item }) {
  const goal = it.target.secs ?? 30, stretch = it.kind === 'stretch'
  return <><h2 className="center" style={{ fontSize: '1.6rem' }}>{it.done ? 'All done' : `${stretch ? 'Round' : 'Set'} ${Math.min(it.sets.length + 1, it.target.sets)} of ${it.target.sets}`}</h2><p className="center dim">{goal}{it.target.secsMax ? `–${it.target.secsMax}` : ''} seconds{stretch && it.target.sets === 2 ? ', then change sides' : it.target.perSide ? ' each side' : ''}</p><Timed it={it} goal={goal} count="up" /><Button wide onClick={() => { primeSound(); const x = Math.round(W.timerSecs(get().active!.items.find(i => i.key === it.key)!)); W.completeSet(it.key, { secs: x >= 3 ? x : goal }) }}>{it.done ? 'Log an extra round' : stretch ? 'Done' : 'Complete set'}</Button></>
}
function Cardio({ it }: { it: Item }) {
  const s = useStore(), prev = s.workouts.flatMap(w => w.items).filter(i => i.ex === it.ex && i.cardio).at(-1)?.cardio, tread = ['treadmill-walk', 'incline-walk', 'walk-jog', 'easy-cardio'].includes(it.ex)
  const [v, set] = useState(it.cardio ?? { mins: 0, speed: prev?.speed ?? null, incline: prev?.incline ?? null, km: null })
  const [own, setOwn] = useState<number | null>(it.cardio?.mins ?? null), goal = (it.target.mins ?? 10) * 60
  const log = () => { const t = W.timerSecs(get().active!.items.find(i => i.key === it.key)!) / 60; W.logCardio(it.key, { ...v, mins: own ?? (t >= .5 ? Math.max(1, Math.round(t)) : it.target.mins ?? 5) }) }
  return <><Timed it={it} goal={goal} count="down" />{it.ex === 'incline-walk' && <p className="center small dim">Suggested start: 4–5.5 km/h at 2–5% incline. Adjust for comfort.</p>}
    <div className="two">{tread && <><Field label="Speed">{id => <Num id={id} unit="km/h" max={20} value={v.speed} onChange={speed => set({ ...v, speed })} />}</Field><Field label="Incline">{id => <Num id={id} unit="%" max={20} value={v.incline} onChange={incline => set({ ...v, incline })} />}</Field></>}<Field label="Minutes done">{id => <Num id={id} unit="min" min={1} max={300} value={own} onChange={setOwn} />}</Field><Field label="Distance">{id => <Num id={id} unit="km" max={100} value={v.km} onChange={km => set({ ...v, km })} />}</Field></div>
    <Button wide onClick={log}>{it.done ? 'Update' : `Done${own ? '' : `, log ${it.target.mins} minutes or timer`}`}</Button></>
}
function Swim({ it }: { it: Item }) {
  const s = useStore(), [log, set] = useState(false)
  return <><SwimSteps s={s} date={s.active!.date} /><p className="center dim">Read it once, then leave your phone in your bag. Your session is saved.</p>{it.swim && <div className="note sage">Swim logged. You can log it again to correct it.</div>}<Button wide onClick={() => set(true)}>I’m back, log my swim</Button><Sheet open={log} onClose={() => set(false)} title="How was the water?"><SwimForm mins={it.target.mins ?? 15} onSave={x => { set(false); W.logSwim(it.key, x) }} /></Sheet></>
}
function SetList({ it }: { it: Item }) {
  const [edit, set] = useState<number | null>(null), x = edit != null ? it.sets[edit] : null, [v, sv] = useState<{ kg: number | null; reps: number | null; secs: number | null }>({ kg: null, reps: null, secs: null })
  if (!it.sets.length) return null
  return <Card>{it.sets.map((y, n) => <button key={y.at + '-' + n} className="setrow" onClick={() => { sv({ kg: y.kg, reps: y.reps, secs: y.secs }); set(n) }}><span className="n">{n + 1}</span><span className="grow num-t">{y.secs != null ? `${y.secs} seconds` : `${y.kg != null ? `${y.kg} kg × ` : ''}${y.reps} reps`}</span><span className="small dim">{y.rir != null ? RIR.find(r => r[0] === y.rir)![1] : ''}</span><span className="link small">Edit</span></button>)}
    <button className="link" onClick={() => W.addSet(it.key)}><Plus size={17} />Add a set</button>
    <Sheet open={!!x} onClose={() => set(null)} title={`Set ${(edit ?? 0) + 1}`}>{x && <>{x.secs != null ? <Stepper label="seconds" unit="seconds" step={5} value={v.secs} onChange={secs => sv({ ...v, secs })} /> : <div className={x.kg == null && v.kg == null && ['Bodyweight', 'Band'].includes(exercise(it.ex).equip) ? '' : 'two'}>{!['Bodyweight', 'Band'].includes(exercise(it.ex).equip) && <Stepper label="resistance" unit="kg" step={2.5} value={v.kg} onChange={kg => sv({ ...v, kg })} />}<Stepper label="reps" unit="reps" step={1} max={100} value={v.reps} onChange={reps => sv({ ...v, reps })} /></div>}{it.kind === 'strength' && <Rate it={it} n={edit!} />}<Button wide onClick={() => { W.editSet(it.key, edit!, v); set(null) }}>Save changes</Button><Button kind="ghost" wide onClick={() => { W.removeSet(it.key, edit!); set(null) }}>Remove this set</Button></>}</Sheet></Card>
}

export default function Workout() {
  const s = useStore(), a = s.active, now = useNow(1000)
  const [guide, setGuide] = useState(false), [swap, setSwap] = useState(false), [leave, setLeave] = useState(false), [end, setEnd] = useState(false), [toss, setToss] = useState(false), [add, setAdd] = useState(false)
  const [feel, setFeel] = useState<number | null>(null), [note, setNote] = useState(''), [rec, setRec] = useState<WorkoutRecord | null>(null), [pts, setPts] = useState(0)
  const it = a?.items[a.idx]
  useEffect(() => {
    W.settle()
    document.title = 'Session · Bloom'
    let lock: { release(): Promise<void> } | null = null, live = true
    const hold = () => { if (document.visibilityState === 'visible') (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof lock> } }).wakeLock?.request('screen').then(l => { if (live) lock = l; else void l?.release() }).catch(() => { }) }
    hold(); document.addEventListener('visibilitychange', hold)
    const beat = setInterval(() => { if (document.visibilityState === 'visible' && get().active && !get().active!.pausedAt) W.heartbeat() }, 60e3)
    return () => { live = false; clearInterval(beat); document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => { }) }
  }, [])
  useEffect(() => { scrollTo(0, 0); setGuide(false) }, [it?.key])
  const allDone = !!a && a.items.every(i => i.done || i.skipped)

  if (rec) return <main className="gym"><div className="stack center" style={{ alignItems: 'center', paddingTop: 24 }}><svg viewBox="0 0 100 100" width="96" aria-hidden><circle cx="50" cy="50" r="46" fill="var(--t-peach)" /><path d="M30 52 l14 14 28 -32" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg><h1>You did that.</h1><p className="dim">{rec.title} · {rec.mins} {rec.mins === 1 ? 'minute' : 'minutes'}{rec.items.some(i => i.sets.length) && ` · ${rec.items.reduce((x, i) => x + i.sets.length, 0)} sets`}</p>{pts > 0 && <span className="tag" style={{ fontSize: '1rem', padding: '6px 16px' }}>+{pts} Bloom Points</span>}{rec.early && <p className="it">You finished where today asked you to. Full credit.</p>}</div><RecordItems r={rec} /><Button wide onClick={() => go('/', true)}>Back to today</Button><Button kind="ghost" wide onClick={() => go('/me/garden', true)}>See my garden</Button></main>
  if (!a || !it) return <main className="gym"><h1>No session running</h1><p className="dim">Choose one from Train and it will open here.</p><Button onClick={() => go('/train', true)}>Go to Train</Button></main>

  const e = exercise(it.ex), left = Math.round(estimate(a.items) / 60), logged = W.anythingLogged(a)
  const finish = () => { const before = s.points.reduce((x, p) => x + p.pts, 0), r = W.finish(feel, note.trim()); setPts(get().points.reduce((x, p) => x + p.pts, 0) - before); setEnd(false); setLeave(false); setRec(r); scrollTo(0, 0) }
  return <main className="gym">
    <div className="gtop"><button className="icon" aria-label="Leave session" onClick={() => setLeave(true)}><X /></button><div className="gtime"><b role="timer" aria-label="Elapsed time">{mmss(W.elapsed(a, now))}</b><span>{a.pausedAt ? 'Paused' : left ? `about ${left} min left` : 'All done'}</span></div><button className="icon" aria-label={a.pausedAt ? 'Resume session' : 'Pause session'} onClick={W.pause}>{a.pausedAt ? <Play /> : <Pause />}</button></div>
    <div className="segs">{a.items.map((i, n) => <button key={i.key} aria-label={`${exercise(i.ex).name}${i.done ? ', done' : i.skipped ? ', skipped' : ''}`} aria-current={n === a.idx ? 'step' : undefined} className={`${i.done ? 'done' : i.skipped ? 'skip' : i.sets.length ? 'part' : ''} ${n === a.idx ? 'cur' : ''}`} onClick={() => W.goTo(n)}><i /></button>)}</div>
    {a.rest ? <><Rest /><div className="between"><span className="dim small">{a.items.find(i => i.key === a.rest!.item)?.done ? 'Up next' : 'Coming up'}</span><b>{(() => { const c = a.items.find(i => i.key === a.rest!.item)!; if (!c.done) return `${exercise(c.ex).name}, set ${c.sets.length + 1}`; const nx = a.items.find((i, k) => k > a.idx && !i.done && !i.skipped); return nx ? exercise(nx.ex).name : 'Finish' })()}</b></div><SetList it={a.items.find(i => i.key === a.rest!.item) ?? it} /></> : <>
      {it.kind !== 'swim' && <ExerciseArt key={it.ex} id={it.ex} />}
      <div><div className="between"><h1 style={{ fontSize: '2rem' }}>{e.name}</h1>{it.kind === 'cardio' || it.done ? <span className="tag">{it.done ? 'Done' : targetText(it)}</span> : null}</div><p className="dim small mt">{it.sub ? `In place of ${exercise(it.sub).name.toLowerCase()} · ` : ''}{e.muscles.join(', ')}</p></div>
      {it.skipped && <div className="note between"><span>{it.hurt ? 'Stopped because it hurt. Good call.' : 'Skipped for today. That’s fine.'}</span>{!it.hurt && <button className="link" onClick={() => W.unskip(it.key)}>Bring back</button>}</div>}
      {allDone && <Button wide onClick={() => setEnd(true)}>Finish session</Button>}
      {!it.hurt && (it.kind === 'strength' ? <Strength key={it.key} it={it} /> : it.kind === 'cardio' ? <Cardio key={it.key} it={it} /> : it.kind === 'swim' ? <Swim key={it.key} it={it} /> : <Hold key={it.key} it={it} />)}
      <SetList it={it} />
      <Card><button className="between" aria-expanded={guide} onClick={() => setGuide(!guide)} style={{ minHeight: 44 }}><h3>Setup and technique</h3><ChevronDown size={20} style={{ rotate: guide ? '180deg' : '0deg', transition: '.2s' }} /></button>{guide && <Guide id={it.ex} />}</Card>
      <div className="between wrap"><button className="link" onClick={() => setAdd(true)}><Plus size={17} />Add an exercise</button>{it.kind !== 'cardio' && !it.hurt && <button className="link" style={{ color: 'var(--warn)' }} onClick={() => { W.flagHurt(it.key); say('Stopped. If pain continues, please have it checked.') }}>This hurts</button>}</div>
    </>}
    <div className="gnav"><div><button disabled={a.idx === 0} onClick={() => W.goTo(a.idx - 1)}><ArrowLeft size={20} />Previous</button><button onClick={() => setSwap(true)}><ArrowLeftRight size={20} />Swap</button><button disabled={it.done || it.skipped} onClick={() => W.skip(it.key)}><SkipForward size={20} />Skip</button>{a.idx === a.items.length - 1 ? <button onClick={() => setEnd(true)}><Tick size={20} />Finish</button> : <button onClick={() => W.goTo(a.idx + 1)}><ArrowRight size={20} />Next</button>}</div></div>
    <Sheet open={swap} onClose={() => setSwap(false)} title={`Instead of ${e.name.toLowerCase()}`}><Picker exclude={it.ex} first={alternatives(it.ex).map(x => x.id)} onPick={id => { W.substitute(it.key, id); setSwap(false) }} /></Sheet>
    <Sheet open={add} onClose={() => setAdd(false)} title="Add an exercise"><Picker onPick={id => { W.addExercise(id); setAdd(false) }} /></Sheet>
    <Sheet open={leave} onClose={() => setLeave(false)} title="Leaving for now?"><Button wide onClick={() => { setLeave(false); go('/') }}>Keep it open, I’ll be back</Button>{logged && <Button kind="soft" wide onClick={() => { setLeave(false); setEnd(true) }}>Save and finish early</Button>}<Button kind="ghost" wide onClick={() => { if (logged) { setLeave(false); setToss(true) } else { W.discard(); go('/', true) } }}>{logged ? 'Delete this session' : 'Close without saving'}</Button></Sheet>
    <Sheet open={end} onClose={() => setEnd(false)} title={allDone ? 'All done' : 'Finish here?'}>{logged ? <><p>{allDone ? 'Beautiful work.' : 'What you’ve done is complete as it is, and it’s fully counted.'}</p><Scale id="feel" value={feel} onChange={setFeel} /><Field label="A note, if you like">{id => <textarea id={id} value={note} onChange={x => setNote(x.target.value)} placeholder="Seat height, a small win, how it felt" />}</Field><Button wide onClick={finish}>Save session</Button></> : <><p>Nothing is logged yet. Even one set or a short walk is enough to save.</p><Button wide onClick={() => setEnd(false)}>Keep going</Button><Button kind="ghost" wide onClick={() => { W.discard(); go('/', true) }}>Close without saving</Button></>}</Sheet>
    <Confirm open={toss} title="Delete this session?" text="The sets you logged today will be lost. You can also save what you’ve done and finish early." yes="Delete session" no="Keep it" onNo={() => setToss(false)} onYes={() => { W.discard(); go('/', true) }} />
  </main>
}
