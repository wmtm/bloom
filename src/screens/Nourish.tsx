import { Camera, HeartHandshake, Lightbulb, Moon, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Field, go, Head, Num, Page, Row, Seg, Sheet } from '../components/ui'
import { addDays, clockOf, relDay, today, type ISO } from '../lib/date'
import { delPhoto } from '../lib/db'
import { CRAVINGS, IDEAS, PROTEIN, SLOTS } from '../lib/nourish'
import { save as savePhoto, usePhoto } from '../lib/photos'
import { progress, uid } from '../lib/programme'
import { day, say, trainedOn, useStore, useToday, waterOf, waterTarget } from '../lib/store'
import type { Meal, Slot } from '../lib/types'

export const addWater = (date: ISO, ml: number) => day(date, d => { (d.water ??= []).push({ id: uid(), ml, at: Date.now() }) })
export function WaterGlass({ v, size = 120 }: { v: number; size?: number }) {
  const h = 4 + Math.min(1, v) * 82, y = 104 - h
  return <svg className="glass" viewBox="0 0 80 112" height={size * 1.3} width={size * .93} role="img" aria-label={`Water: ${Math.round(v * 100)}% of today’s guide`}><defs><clipPath id="gl"><path d="M9 8 L17 98 Q18 105 25 105 H55 Q62 105 63 98 L71 8Z" /></clipPath></defs>
    <g clipPath="url(#gl)"><rect width="80" height="112" fill="var(--water-soft)" /><g style={{ transform: `translateY(${y}px)`, transition: 'transform .8s cubic-bezier(.3,1.3,.5,1)' }}><path d="M-20 4 Q-10 -2 0 4 T20 4 T40 4 T60 4 T80 4 T100 4 V130 H-20Z" fill="var(--water)" /></g>{v >= 1 && <path d="M40 60 C28 56 28 40 40 34 C52 40 52 56 40 60Z" fill="#fff" opacity=".5" />}</g>
    <path d="M9 8 L17 98 Q18 105 25 105 H55 Q62 105 63 98 L71 8" fill="none" stroke="var(--water)" strokeWidth="2.6" strokeLinecap="round" /></svg>
}
function Plate() {
  const [on, set] = useState<number | null>(null)
  const parts: [string, string, string, string][] = [['Vegetables', 'Half your plate: salad, brèdes, cooked or raw.', 'M100 12 A88 88 0 0 0 100 188Z', '#8FB08F'], ['Protein', 'A quarter: chicken, fish, prawns, eggs, beans.', 'M104 12 A88 88 0 0 1 188 98 H104Z', '#D9937C'], ['Carbohydrates', 'A quarter: rice, bread, potatoes, noodles.', 'M104 102 H188 A88 88 0 0 1 104 188Z', '#E9CB8C'], ['Healthy fats', 'A little: avocado, olive oil, nuts, cheese.', '', '#C5B8D9']]
  return <div className="stack"><svg viewBox="0 0 200 200" className="plate" role="group" aria-label="Plate guide"><circle cx="102" cy="100" r="98" fill="var(--sunk)" />{parts.slice(0, 3).map(([n, , d, c], i) => <path key={n} d={d} fill={c} opacity={on == null || on === i ? 1 : .4} onClick={() => set(on === i ? null : i)} style={{ cursor: 'pointer', transition: '.2s' }} />)}<circle cx="102" cy="100" r="19" fill={parts[3][3]} stroke="var(--card)" strokeWidth="4" opacity={on == null || on === 3 ? 1 : .5} onClick={() => set(on === 3 ? null : 3)} style={{ cursor: 'pointer' }} /></svg>
    <div className="chips" style={{ justifyContent: 'center' }}>{parts.map(([n, , , c], i) => <button key={n} className={on === i ? 'on' : ''} aria-pressed={on === i} onClick={() => set(on === i ? null : i)}><i style={{ width: 12, height: 12, borderRadius: 6, background: c }} />{n}</button>)}</div><p className="center small dim" style={{ minHeight: '1.4em' }}>{on != null ? parts[on][1] : 'A guide, never a rule.'}</p></div>
}
const blank = (): Meal => ({ items: [], note: '', protein: null, satisfied: null, photo: null })
function MealSheet({ slot, date, onClose }: { slot: Slot | null; date: ISO; onClose: () => void }) {
  const s = useStore(), m = (slot && s.days[date]?.meals?.[slot]) || blank(), url = usePhoto(m.photo), [txt, setTxt] = useState(''), [busy, setBusy] = useState(false)
  const put = (x: Partial<Meal>) => day(date, d => { const all = d.meals ??= {}; all[slot!] = { ...(all[slot!] ?? blank()), ...x } })
  const toggle = (n: string, p?: 0 | 1 | 2 | 3) => { const has = m.items.includes(n); put({ items: has ? m.items.filter(i => i !== n) : [...m.items, n], ...(!has && p != null && (m.protein ?? -1) < p ? { protein: p } : {}) }) }
  const photo = async (f?: File) => { if (!f) return; setBusy(true); try { const id = 'meal-' + uid(); await savePhoto(id, f, false); if (m.photo) await delPhoto(m.photo); put({ photo: id }) } catch { say('That image couldn’t be opened. Try a JPEG or PNG.') } setBusy(false) }
  const close = () => { if (txt.trim()) { toggle(txt.trim()); setTxt('') } onClose() }
  const recent = slot ? [...new Set(Object.entries(s.days).sort(([a], [b]) => b.localeCompare(a)).flatMap(([, d]) => d.meals?.[slot]?.items ?? []))].filter(x => !IDEAS.some(i => i.name === x) && !m.items.includes(x)).slice(0, 4) : []
  return <Sheet open={!!slot} onClose={close} title={SLOTS.find(x => x.id === slot)?.name ?? ''}>{slot && <>
    {m.items.length > 0 && <Card className="list">{m.items.map(i => <Row key={i} title={i} right={<button className="icon" aria-label={`Remove ${i}`} onClick={() => toggle(i)}><Trash2 size={17} className="dim" /></button>} />)}</Card>}
    <form className="flex" onSubmit={e => { e.preventDefault(); if (txt.trim()) { toggle(txt.trim()); setTxt('') } }}><input aria-label="What did you have?" placeholder="What did you have?" value={txt} maxLength={80} onChange={e => setTxt(e.target.value)} /><Button type="submit" className="sm" disabled={!txt.trim()}>Add</Button></form>
    <div className="chips">{[...recent.map(n => ({ name: n, protein: undefined })), ...IDEAS.filter(i => i.slots[0] === slot && !m.items.includes(i.name)).slice(0, 5)].map(i => <button key={i.name} style={{ textAlign: 'left', padding: '8px 16px' }} onClick={() => toggle(i.name, i.protein)}>{i.name}</button>)}</div>
    <div className="stack s"><span className="flabel">Protein, roughly</span><Seg label="Protein portion" value={m.protein} onChange={v => put({ protein: v })} options={[0, 1, 2, 3].map(i => [i as 0 | 1 | 2 | 3, PROTEIN[i]])} /></div>
    <div className="stack s"><span className="flabel">Were you satisfied afterwards?</span><Seg label="Satisfied" value={m.satisfied} onChange={v => put({ satisfied: v })} options={[['yes', 'Yes'], ['nearly', 'Nearly'], ['no', 'Still hungry']]} />{m.satisfied === 'no' && <p className="small">Then have some more. Something with protein or fibre will last longest.</p>}</div>
    <Field label="Note">{id => <input id={id} value={m.note} maxLength={200} onChange={e => put({ note: e.target.value })} />}</Field>
    {url && <div style={{ position: 'relative' }}><img src={url} alt="Your meal" style={{ width: '100%', borderRadius: 24, display: 'block' }} /><button className="icon" style={{ position: 'absolute', right: 8, top: 8, background: 'var(--card)' }} aria-label="Remove photo" onClick={() => { void delPhoto(m.photo!); put({ photo: null }) }}><Trash2 size={18} /></button></div>}
    <label className="btn soft wide filebtn"><Camera size={18} />{busy ? 'Saving…' : m.photo ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" onChange={e => { void photo(e.target.files?.[0]); e.target.value = '' }} /></label>
    <Button wide onClick={close}>Done</Button></>}</Sheet>
}
function Water({ date }: { date: ISO }) {
  const s = useStore(), d = s.days[date], v = waterOf(d), t = waterTarget(s, d), [own, set] = useState(false), [ml, setMl] = useState<number | null>(330)
  const extra = (k: string) => day(date, x => { const e = x.extra ?? []; x.extra = e.includes(k) ? e.filter(i => i !== k) : [...e, k] })
  return <Card><div className="flex" style={{ gap: 20 }}><WaterGlass v={v / t} size={116} /><div className="grow stack s"><h2>Water</h2><p><span className="big">{Math.round(v / 10) / 100}</span> <span className="dim">of {t / 1000} litres</span></p><div className="chips">{[250, 500].map(n => <button key={n} onClick={() => addWater(date, n)}>{n} ml</button>)}<button onClick={() => set(true)}>Other</button>{v > 0 && <button aria-label="Undo last drink" onClick={() => day(date, x => { x.water?.pop() })}><Undo2 size={17} /></button>}</div></div></div>
    <div className="chips">{[['hot', 'Hot day'], ['active', trainedOn(s, date) ? 'Trained today' : 'Active day']].map(([k, n]) => <button key={k} aria-pressed={!!d?.extra?.includes(k)} className={d?.extra?.includes(k) ? 'on' : ''} onClick={() => extra(k)}>{n} +250 ml</button>)}</div>
    <Sheet open={own} onClose={() => set(false)} title="How much?"><Num label="Amount" unit="ml" min={10} max={2000} value={ml} onChange={setMl} /><Button wide disabled={!ml} onClick={() => { addWater(date, ml!); set(false) }}>Add</Button></Sheet></Card>
}
function Fast({ date }: { date: ISO }) {
  const s = useStore(), p = progress(s.settings.start, date), goal = s.settings.fasting.hours[p.phase - 1]
  const open = [date, addDays(date, -1)].map(d => ({ d, f: s.days[d]?.fast })).find(x => x.f && !x.f.to)
  const h = open ? (Date.now() - open.f!.from) / 36e5 : 0
  return <Card tone="lilac"><div className="flex"><Moon size={22} /><h2>Overnight pause</h2></div>{open ? <><p>Last ate at {clockOf(open.f!.from)}, about {h < 1 ? 'less than an hour' : `${Math.floor(h)} hour${Math.floor(h) === 1 ? '' : 's'}`} ago. {h >= goal ? 'That’s your whole window. Time for breakfast.' : `Your comfortable window is around ${goal} hours.`}</p><Button wide onClick={() => { day(open.d, x => { x.fast!.to = Date.now() }); say('Good. Enjoy your meal.') }}>I’m hungry, I’m eating</Button><p className="small dim">Eating whenever you’re hungry is always the right call.</p></> : <><p>If it feels comfortable, leave around {goal} hours between dinner and breakfast. Longer isn’t better.</p><Button kind="soft" wide onClick={() => day(date, x => { x.fast = { from: Date.now(), to: null } })}>I’ve finished eating for today</Button></>}</Card>
}
export default function Nourish() {
  const s = useStore(), now = useToday(), [off, setOff] = useState(0), date = addDays(now, off), [slot, setSlot] = useState<Slot | null>(null), [crave, setCrave] = useState(false), [c, setC] = useState<string | null>(null)
  const meals = s.days[date]?.meals ?? {}, palms = Object.values(meals).reduce((a, m) => a + (m?.protein ? [0, .5, 1, 2][m.protein] : 0), 0), pick = CRAVINGS.find(x => x.id === c)
  const [lo, hi] = s.settings.protein, need = Math.round((lo + hi) / 2 / 27)
  return <Page title="Nourish" sub="Eat well, enjoy it, move on with your day.">
    <button className="card peach" style={{ width: '100%' }} onClick={() => { setC(null); setCrave(true) }}><span className="flex"><HeartHandshake size={26} strokeWidth={1.6} /><span className="grow"><h2>What am I craving?</h2><span className="rs">Friendly ideas, no judgement</span></span></span></button>
    <Head right={<div className="flex" style={{ gap: 0 }}><button className="icon" aria-label="Previous day" onClick={() => setOff(off - 1)}>‹</button><span className="small dim">{relDay(date, now)}</span><button className="icon" aria-label="Next day" disabled={off >= 0} style={{ opacity: off >= 0 ? .3 : 1 }} onClick={() => setOff(off + 1)}>›</button></div>}>Meals</Head>
    <div className="mealbtns">{SLOTS.map(x => { const m = meals[x.id], has = !!m && (m.items.length > 0 || m.protein != null || !!m.photo || !!m.note); return <button key={x.id} className={`meal ${has ? 'has' : ''}`} onClick={() => setSlot(x.id)}><h3>{x.name}</h3>{has ? <><span className="small dim" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{m!.items.join(', ') || m!.note || 'Noted'}</span><span className="pdots" aria-label={`Protein: ${PROTEIN[m!.protein ?? 0]}`}>{[1, 2, 3].map(i => <i key={i} className={(m!.protein ?? 0) >= i ? 'on' : ''} />)}</span></> : <span className="small dim">{x.id === 'snack' ? 'If you fancy' : 'Add, or leave it'}</span>}</button> })}</div>
    {palms > 0 && <p className="small dim">About {palms} {palms === 1 ? 'palm' : 'palms'} of protein so far. {need} across the day is roughly {lo}–{hi} g.</p>}
    <Water date={date} />
    {s.settings.fasting.on && off === 0 && <Fast date={date} />}
    <Card className="list"><Row icon={<Lightbulb size={19} />} title="What could I have?" sub="Takeaway, supermarket and ten-minute ideas" onClick={() => go('/nourish/ideas')} /></Card>
    <Head>A balanced plate</Head><Plate />
    {!s.settings.fasting.on && <button className="link small" onClick={() => go('/me/settings')}>Overnight fasting tracker is off. Change in Settings</button>}
    <MealSheet slot={slot} date={date} onClose={() => setSlot(null)} />
    <Sheet open={crave} onClose={() => setCrave(false)} title="What am I craving?"><div className="chips">{CRAVINGS.map(x => <button key={x.id} className={c === x.id ? 'on' : ''} aria-pressed={c === x.id} onClick={() => setC(x.id)}>{x.name}</button>)}</div>{pick && <div className="stack" aria-live="polite"><p style={{ fontSize: '1.1rem' }}>{pick.text}</p><Card tone="sage"><ul className="dots">{pick.ideas.map(i => <li key={i}>{i}</li>)}</ul></Card>{pick.id === 'hungry' && <Button onClick={() => { setCrave(false); go('/nourish/ideas') }}>Find something to eat</Button>}</div>}</Sheet>
  </Page>
}
export function Ideas() {
  const [slot, set] = useState<Slot>(() => { const h = Number(clockOf(Date.now()).slice(0, 2)); return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner' }), [w, setW] = useState('Anywhere')
  const list = IDEAS.filter(i => i.slots.includes(slot) && (w === 'Anywhere' || i.where === w))
  const log = (i: typeof IDEAS[number]) => { day(today(), d => { const a = d.meals ??= {}, m = a[slot] ??= blank(); if (!m.items.includes(i.name)) m.items.push(i.name); m.protein = Math.max(m.protein ?? 0, i.protein) as Meal['protein'] }); say(`Added to ${SLOTS.find(x => x.id === slot)!.name.toLowerCase()}`) }
  return <Page title="What could I have?" sub="Easy to buy, order or assemble." up="/nourish"><Seg label="Meal" value={slot} onChange={set} options={SLOTS.map(x => [x.id, x.name])} /><div className="scroll">{['Anywhere', 'Takeaway', 'Supermarket', 'Restaurant', 'At home'].map(x => <button key={x} className={`chip ${w === x ? 'on' : ''}`} aria-pressed={w === x} onClick={() => setW(x)}>{x}</button>)}</div>
    {list.length ? <Card className="list">{list.map(i => <Row key={i.name} title={i.name} sub={<>{i.tip} <span className="dim">· {i.where}</span></>} right={<Button kind="soft" className="sm" aria-label={`Add ${i.name}`} onClick={() => log(i)}>Add</Button>} />)}</Card> : <p className="empty">Nothing here for this meal. Try “Anywhere”.</p>}</Page>
}
