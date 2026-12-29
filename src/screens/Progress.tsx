import { Camera, Download, Eye, Grid3x3, Lock, Map, Trash2, Trophy, Unlock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Bars, Line, type Pt } from '../components/Charts'
import { Button, Card, Confirm, Empty, Field, go, back, Head, Num, Page, Row, Scale, Seg, Sheet } from '../components/ui'
import { addDays, diffDays, fmt, isISO, mondayOf, short, today, type ISO } from '../lib/date'
import { delPhoto } from '../lib/db'
import { exercise } from '../lib/exercises'
import { share } from '../lib/files'
import { BADGES, sessionsByWeek, swims } from '../lib/garden'
import * as ph from '../lib/photos'
import { assessmentSlots, uid } from '../lib/programme'
import { history, topKg } from '../lib/progression'
import { say, smokeFree, update, useStore, useToday } from '../lib/store'
import type { Assessment, PhotoMeta, State } from '../lib/types'

type K = 'weight' | 'waist' | 'stomach' | 'hip' | 'arm' | 'thigh'
const M: [K, string, string, number, number][] = [['weight', 'Weight', 'kg', 30, 250], ['waist', 'Waist', 'cm', 40, 200], ['stomach', 'Stomach, at navel', 'cm', 40, 200], ['hip', 'Hips', 'cm', 50, 220], ['arm', 'Upper arm', 'cm', 15, 70], ['thigh', 'Upper thigh', 'cm', 25, 110]]
const shown = (s: State) => M.filter(([k]) => k === 'weight' ? !s.settings.hideWeight : !s.settings.hideMeasures)
const sorted = (s: State) => [...s.assessments].sort((a, b) => a.date.localeCompare(b.date))
const sign = (n: number) => { const r = Math.round(n * 10) / 10; return r === 0 ? '0' : r > 0 ? `+${r}` : `−${Math.abs(r)}` }

/** Weekly totals from the first week with anything logged; weeks in between with nothing are true zeros. */
function weekly(s: State, date: ISO, rows: { date: ISO; v: number }[]): Pt[] {
  if (!rows.length) return []
  const by: Record<string, number> = {}
  rows.forEach(r => { by[mondayOf(r.date)] = (by[mondayOf(r.date)] ?? 0) + r.v })
  const end = mondayOf(date), out: Pt[] = []
  for (let w = Object.keys(by).sort()[0]; w <= end; w = addDays(w, 7)) out.push({ date: w, v: Math.round((by[w] ?? 0) * 10) / 10 })
  return out.slice(-12)
}
const checkins = (s: State, k: string): Pt[] => {
  const by: Record<string, number[]> = {}
  for (const [d, x] of Object.entries(s.days)) { const v = x.checkin?.[k]; if (v != null) (by[mondayOf(d)] ??= []).push(v) }
  return Object.entries(by).sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, v: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 }))
}
export default function Progress() {
  const s = useStore(), date = useToday(), [m, setM] = useState<K>(s.settings.hideWeight ? 'waist' : 'weight'), [w, setW] = useState<'energy' | 'sleep' | 'mood'>('energy')
  const as = sorted(s), metrics = shown(s), cur = metrics.find(x => x[0] === m) ?? metrics[0], pts = cur ? as.filter(a => a[cur[0]] != null).map(a => ({ date: a.date, v: a[cur[0]]!, label: `${a.label} · ${short(a.date)}` })) : []
  const slots = assessmentSlots(s.settings.start, date), wk = sessionsByWeek(s), sess = weekly(s, date, Object.entries(wk).map(([date, v]) => ({ date, v })))
  const cardio = weekly(s, date, [...s.activities.filter(a => ['Walk', 'Run', 'Dancing'].includes(a.type)).map(a => ({ date: a.date, v: a.mins })), ...s.workouts.flatMap(x => x.items.filter(i => i.cardio || i.swim).map(i => ({ date: x.date, v: i.cardio?.mins ?? i.swim!.mins })))])
  const well = checkins(s, w), exs = [...new Set(s.workouts.flatMap(x => x.items.filter(i => topKg(i) != null).map(i => i.ex)))]
  const bests = exs.map(ex => { const h = history(s, ex), top = h.reduce((a, b) => (topKg(b.item) ?? 0) > (topKg(a.item) ?? 0) ? b : a), first = topKg(h.find(x => topKg(x.item) != null)!.item)!; return { ex, kg: topKg(top.item)!, date: top.record.date, up: topKg(top.item)! - first } }).sort((a, b) => b.up - a.up || b.kg - a.kg)
  const sw = swims(s), longest = sw.reduce((a, b) => Math.max(a, b.continuous ?? 0), 0), far = sw.reduce((a, b) => Math.max(a, b.km ?? 0), 0)
  const fresh = !s.workouts.length && !s.activities.length && !as.length
  return <Page title="My journal" sub={fresh ? 'Blank pages are a lovely place to start. Everything here comes from what you log.' : 'Many kinds of progress, all of them yours.'}>
    <div className="two"><Card tone="sage"><span className="big">{s.workouts.length}</span><span className="small">sessions, all counted</span></Card><Card tone="lilac"><span className="big">{s.smoke.quit ? smokeFree(s, date).days : Object.keys(wk).length}</span><span className="small">{s.smoke.quit ? 'smoke-free days' : 'weeks you showed up'}</span></Card></div>
    <Card className="list"><Row icon={<Camera size={19} />} title="Photo journal" sub={s.photos.length ? `${s.photos.length} private ${s.photos.length === 1 ? 'photo' : 'photos'}` : 'Private, on this device only'} onClick={() => go('/progress/photos')} /><Row icon={<Trophy size={19} />} title="Milestones" sub={`${Object.keys(s.achievements).length} of ${BADGES.length} collected`} onClick={() => go('/me/achievements')} /><Row icon={<Map size={19} />} title="The 90-day journey" sub="Twelve weeks, twelve flowers" onClick={() => go('/me/journey')} /></Card>
    {s.settings.goals.length > 0 && <><Head right={<button className="link small" onClick={() => go('/me/settings')}>Edit</button>}>What I’m growing towards</Head><Card tone="peach"><ul className="dots">{s.settings.goals.map(g => <li key={g}>{g}</li>)}</ul><p className="small dim">Directions, not promises. Bodies choose where they change first; strength, movement and time do the rest.</p></Card></>}
    <Head>Monthly pages</Head><Card className="list">{slots.map(x => { const a = as.find(y => y.slot === x.id); return <Row key={x.id} title={x.label} sub={a ? `Written ${short(a.date)}` : x.date <= date ? 'Ready when you are' : `Around ${short(x.date)}`} onClick={() => go('/progress/entry/' + x.id)} right={a ? <span className="tag">Written</span> : undefined} /> })}{as.filter(a => !a.slot).map(a => <Row key={a.id} title={a.label} sub={short(a.date)} onClick={() => go('/progress/entry/' + a.id)} />)}<Row title="Add another entry" sub="Any day you like" onClick={() => go('/progress/entry/new')} /></Card>
    {cur && <><Head>Measurements</Head><div className="scroll">{metrics.map(([k, n]) => <button key={k} className={`chip ${k === cur[0] ? 'on' : ''}`} aria-pressed={k === cur[0]} onClick={() => setM(k)}>{n}</button>)}</div><Card>{pts.length ? <Line data={pts} unit={cur[2]} name={cur[1]} /> : <Empty>No {cur[1].toLowerCase()} entries yet. Only values you write down are ever shown.</Empty>}{as.length > 0 && metrics.some(([k]) => as.some(a => a[k] != null)) && <Deltas s={s} />}</Card></>}
    <Head>Sessions each week</Head><Card>{sess.length ? <Bars data={sess} unit="sessions" name="Sessions" /> : <Empty>Your first session will start this chart.</Empty>}</Card>
    <Head right={exs.length ? <button className="link small" onClick={() => go('/train/library')}>Library</button> : undefined}>Strength, personal bests</Head>{bests.length ? <Card className="list">{bests.slice(0, 8).map(b => <Row key={b.ex} title={exercise(b.ex).name} sub={`${short(b.date)}${b.up > 0 ? ` · up ${Math.round(b.up * 100) / 100} kg since you started` : ''}`} right={<span className="big" style={{ fontSize: '1.35rem' }}>{b.kg} kg</span>} onClick={() => go('/train/ex/' + b.ex)} />)}</Card> : <Empty>Log your resistance during a workout and your best sets will appear here.</Empty>}
    <Head>Heart and lungs</Head><Card>{cardio.length ? <Bars data={cardio} unit="minutes" name="Walking, swimming and cardio" /> : <Empty>Walking, swimming and treadmill minutes will add up here.</Empty>}{sw.length > 0 && <Row title="Swimming bests" sub={[longest && `${longest} minutes non-stop`, far && `${Math.round(far * 1000)} metres in one swim`].filter(Boolean).join(' · ') || `${sw.length} swims so far`} onClick={() => go('/train/swim')} />}</Card>
    <Head>How I’ve felt</Head><Card><Seg label="Measure" value={w} onChange={setW} options={[['energy', 'Energy'], ['sleep', 'Sleep'], ['mood', 'Mood']]} />{well.length ? <Line data={well} unit="of 5" name={`Weekly average ${w}`} /> : <Empty>Your daily check-ins become a weekly picture here.</Empty>}</Card>
  </Page>
}
function Deltas({ s }: { s: State }) {
  const as = sorted(s), rows = shown(s).map(([k, n, u]) => { const v = as.filter(a => a[k] != null); return v.length ? { n, u, last: v.at(-1)![k]!, base: v.length > 1 ? v.at(-1)![k]! - v[0][k]! : null, prev: v.length > 1 ? v.at(-1)![k]! - v.at(-2)![k]! : null } : null }).filter(x => x != null)
  return <div className="delta small"><span className="dim">Latest</span><span /><span className="dim r">Since start</span><span className="dim r">Since last</span>{rows.map(r => [<span key="a">{r.n}</span>, <b key="b" className="r">{r.last} {r.u}</b>, <span key="c" className="r">{r.base == null ? '–' : sign(r.base)}</span>, <span key="d" className="r">{r.prev == null ? '–' : sign(r.prev)}</span>])}</div>
}
export function Entry({ id }: { id: string }) {
  const s = useStore(), slot = assessmentSlots(s.settings.start, today()).find(x => x.id === id), old = s.assessments.find(a => a.id === id || (slot && a.slot === slot.id))
  const [a, set] = useState<Assessment>(() => old ?? { id: uid(), date: today(), label: slot?.label ?? 'Journal entry', slot: slot?.id ?? null, weight: slot?.id === 'baseline' && !s.settings.hideWeight ? s.settings.startWeight : null, waist: null, stomach: null, hip: null, arm: null, thigh: null, energy: null, clothes: null, note: '' }), [del, setDel] = useState(false)
  const p = (x: Partial<Assessment>) => set(o => ({ ...o, ...x }))
  const save = () => { update(x => { x.assessments = [...x.assessments.filter(y => y.id !== a.id), a] }); say('Saved to your journal'); back('/progress') }
  return <Page title={a.label} sub="Fill in what you like and leave the rest blank." up="/progress">
    <Field label="Date">{f => <input id={f} type="date" max={today()} value={a.date} onChange={e => isISO(e.target.value) && p({ date: e.target.value })} />}</Field>
    {shown(s).length > 0 && <><div className="two">{shown(s).map(([k, n, u, lo, hi]) => <Field key={k} label={n}>{f => <Num id={f} unit={u} min={lo} max={hi} value={a[k]} onChange={v => p({ [k]: v })} />}</Field>)}</div><p className="small dim">Measure at the same time of day, relaxed, with the tape snug but not tight. Day-to-day changes are normal.</p></>}
    <Scale id="energy" value={a.energy} onChange={v => p({ energy: v })} /><Scale id="clothes" value={a.clothes} onChange={v => p({ clothes: v })} />
    <Field label="In your words">{f => <textarea id={f} rows={5} value={a.note} placeholder="What feels different? What are you proud of?" onChange={e => p({ note: e.target.value })} />}</Field>
    <Button wide onClick={save}>Save this page</Button><Button kind="soft" wide onClick={() => { update(x => { x.assessments = [...x.assessments.filter(y => y.id !== a.id), a] }); go('/progress/photos') }}><Camera size={18} />Save and add photos</Button>{old && <Button kind="ghost" onClick={() => setDel(true)}>Delete this page</Button>}
    <Confirm open={del} title="Delete this page?" text="Its measurements and words will be removed." yes="Delete page" onNo={() => setDel(false)} onYes={() => { update(x => { x.assessments = x.assessments.filter(y => y.id !== a.id) }); go('/progress', true) }} />
  </Page>
}

// ── Photos ──────────────────────────────────────────────────────────────────
const ANGLES: ['front' | 'side' | 'back', string][] = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']]
const Guides = () => <svg className="guides" viewBox="0 0 90 120" preserveAspectRatio="none" aria-hidden><path d="M45 0V120M0 24H90M0 48H90M0 72H90M0 96H90" stroke="#fff" strokeOpacity=".75" strokeWidth=".5" strokeDasharray="2 2" /></svg>
function Photo({ id, alt, cap, guides }: { id: string; alt: string; cap?: string; guides?: boolean }) { const u = usePhotoUrl(id); return <span className="ph">{u && <img src={u} alt={alt} />}{guides && <Guides />}{cap && <span className="cap">{cap}</span>}</span> }
const usePhotoUrl = (id: string) => ph.usePhoto(id)
export function Photos() {
  const s = useStore(), date = useToday(), [ready, setReady] = useState<'?' | 'locked' | 'open'>('?'), [has, setHas] = useState(false), [angle, setAngle] = useState<'front' | 'side' | 'back'>('front'), [when, setWhen] = useState(date)
  const [guides, setG] = useState(false), [view, setView] = useState<PhotoMeta | null>(null), [del, setDel] = useState(false), [code, setCode] = useState(''), [pass, setPass] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [l, setL] = useState(''), [r, setR] = useState('')
  const picking = useRef(false) // the camera can briefly hide the page; that shouldn't lock the journal mid-photo
  const check = async () => { setHas(await ph.hasLock()); setReady(await ph.isLocked() ? 'locked' : 'open') }
  useEffect(() => { void check(); const hide = () => { if (document.visibilityState === 'hidden' && !picking.current) { ph.lockNow(); void check() } }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide) }, [])
  const list = s.photos.filter(p => p.angle === angle).sort((a, b) => a.date.localeCompare(b.date)), A = list.find(p => p.id === l) ?? list[0], B = list.find(p => p.id === r) ?? list.at(-1)
  const add = async (f?: File) => { if (!f) return; setBusy(true); const id = 'body-' + uid(); try { await ph.save(id, f, true); update(x => { x.photos.push({ id, date: when, angle, purpose: 'progress' }) }); say('Saved on this device') } catch (e) { if ((e as Error).message === 'locked') { setReady('locked') } else say('That image couldn’t be saved. Try a JPEG or PNG, or free up some space.') } setBusy(false) }
  const unlock = async () => { setBusy(true); if (await ph.unlock(code)) { setCode(''); setErr(''); await check() } else setErr('That passcode doesn’t match. Try again.'); setBusy(false) }
  const exportOne = async (p: PhotoMeta) => { const x = await ph.read(p.id); if (x) await share(`bloom-${p.date}-${p.angle}.jpg`, x.data, x.type) }
  const due = s.settings.monthlyPhotos && s.photos.length > 0 && diffDays(s.photos.reduce((a, p) => p.date > a ? p.date : a, ''), date) >= 28
  if (ready === '?') return <Page title="Photo journal" up="/progress"><p /></Page>
  if (ready === 'locked') return <Page title="Photo journal" sub="Locked, just for you." up="/progress"><form className="stack" onSubmit={e => { e.preventDefault(); void unlock() }}><Field label="Passcode">{f => <input id={f} type="password" autoComplete="current-password" value={code} onChange={e => setCode(e.target.value)} />}</Field>{err && <p role="alert" style={{ color: 'var(--warn)' }}>{err}</p>}<Button type="submit" wide disabled={!code || busy}>{busy ? 'Opening…' : 'Open'}</Button></form></Page>
  return <Page title="Photo journal" sub="Kept on this device and never uploaded." up="/progress">
    {due && <div className="note">It’s been about a month. Add a new set if you’d like one.</div>}
    <Seg label="Angle" value={angle} onChange={setAngle} options={ANGLES} />
    <Card><Field label="Date of the photo">{f => <input id={f} type="date" max={date} value={when} onChange={e => isISO(e.target.value) && setWhen(e.target.value)} />}</Field><label className="btn primary wide filebtn"><Camera size={18} />{busy ? 'Saving…' : `Add a ${angle} photo`}<input type="file" accept="image/*" onClick={() => { picking.current = true }} ref={el => { if (el) el.oncancel = () => { picking.current = false } }} onChange={e => { picking.current = false; void add(e.target.files?.[0]); e.target.value = '' }} /></label><p className="small dim">Same light, same spot, same distance makes comparing easier.</p></Card>
    {list.length > 1 && <><Head right={<button className="link small" aria-pressed={guides} onClick={() => setG(!guides)}><Grid3x3 size={17} />{guides ? 'Hide guides' : 'Alignment guides'}</button>}>Side by side</Head><div className="two">{([[A, setL, 'Left photo'], [B, setR, 'Right photo']] as const).map(([p, set, n], i) => <div key={i} className="stack s"><Photo id={p!.id} alt={`${angle}, ${fmt(p!.date)}`} guides={guides} /><select aria-label={n} value={p!.id} onChange={e => set(e.target.value)}>{list.map(x => <option key={x.id} value={x.id}>{short(x.date)} {x.date.slice(0, 4)}</option>)}</select></div>)}</div></>}
    <Head>All {angle} photos</Head>{list.length ? <div className="photos">{[...list].reverse().map(p => <button key={p.id} aria-label={`Open ${angle} photo from ${fmt(p.date)}`} onClick={() => setView(p)}><Photo id={p.id} alt="" cap={short(p.date)} /></button>)}</div> : <Empty>No photos here yet. They’re entirely optional.</Empty>}
    <Card className="list">{has ? <Row icon={<Lock size={19} />} title="Passcode is on" sub="Photos are encrypted and lock when you leave" onClick={() => setPass(true)} /> : <Row icon={<Unlock size={19} />} title="Add a passcode" sub="Encrypts your photos on this device" onClick={() => setPass(true)} />}</Card>
    <Sheet open={!!view} onClose={() => setView(null)} title={view ? `${fmt(view.date, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}>{view && <><Photo id={view.id} alt={`${view.angle} photo`} guides={guides} /><div className="two"><Button kind="soft" onClick={() => void exportOne(view)}><Download size={18} />Export</Button><Button kind="danger" onClick={() => setDel(true)}><Trash2 size={18} />Delete</Button></div><Button kind="ghost" onClick={() => setG(!guides)}><Eye size={18} />{guides ? 'Hide guides' : 'Show guides'}</Button></>}</Sheet>
    <Confirm open={del} title="Delete this photo?" text="It will be removed from this device for good, unless you’ve exported it or kept a backup." yes="Delete photo" onNo={() => setDel(false)} onYes={async () => { const id = view!.id; await delPhoto(id); update(x => { x.photos = x.photos.filter(p => p.id !== id) }); setDel(false); setView(null); say('Photo deleted') }} />
    <Sheet open={pass} onClose={() => { setPass(false); setCode('') }} title={has ? 'Photo passcode' : 'Add a passcode'}>{has ? <><p>Your photos are encrypted. Turning this off stores them without a passcode again.</p><Button kind="soft" wide onClick={() => { ph.lockNow(); setPass(false); void check() }}>Lock now</Button><Button kind="ghost" wide disabled={busy} onClick={async () => { setBusy(true); try { await ph.removePasscode(s.photos.map(p => p.id)); say('Passcode removed') } catch { say('Unlock your photos first') } setBusy(false); setPass(false); void check() }}>Turn passcode off</Button></> : <form className="stack" onSubmit={async e => { e.preventDefault(); setBusy(true); try { await ph.setPasscode(code, s.photos.map(p => p.id)); say('Photos encrypted') } catch { say('That didn’t work. Your photos are unchanged.') } setCode(''); setBusy(false); setPass(false); void check() }}><p>Choose something you’ll remember. <b>There is no way to recover it</b>, so keep an exported copy of anything precious.</p><Field label="Passcode" hint="At least 6 characters">{f => <input id={f} type="password" autoComplete="new-password" minLength={6} value={code} onChange={e => setCode(e.target.value)} />}</Field><Button type="submit" wide disabled={code.length < 6 || busy}>{busy ? 'Encrypting…' : 'Encrypt my photos'}</Button></form>}</Sheet>
  </Page>
}
