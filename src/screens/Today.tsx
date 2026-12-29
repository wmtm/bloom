import { CalendarDays, Check as Tick, Clock, Dumbbell, Flower2, Leaf as LeafI, Map, Moon, Ruler, Bell, BriefcaseBusiness, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Companion, Specimen } from '../components/Botany'
import { Button, Card, Check, go, Head, Row, Scale, SCALES, Sheet } from '../components/ui'
import { DAYS, diffDays, fmt, hourNow, mondayOf, relDay, weekday, type ISO } from '../lib/date'
import { award } from '../lib/garden'
import { assessmentSlots, doneFor, estimate, isTraining, nextGym, openWorkouts, phaseMonth, PHASES, plannedFor, progress, setAdvice, buildItems, template, weekInfo, weekSummary, type PlanEntry } from '../lib/programme'
import { isIOS, standalone } from '../lib/reminders'
import { day, habitDone, reviewDue, say, toggleHabit, useStore, useToday, waterOf, waterTarget } from '../lib/store'
import { MoveSheet } from './Train'
import { addWater, WaterGlass } from './Nourish'

const LINES = ['A little stronger, a little closer.', 'A gentle day still moves you forward.', 'Strong first, then weightless.', 'Fresh air counts. So do slow minutes.', 'Finish the week feeling proud.', 'Do something that feels like you.', 'A moment to celebrate everything you did this week.']

export function honourRest(d: ISO) {
  day(d, (x, s) => { x.rested = !x.rested; if (x.rested) award(s, d, 'rest') })
  say('Rest counted. Well done.')
}
export function CheckinSheet({ open, onClose, date }: { open: boolean; onClose: () => void; date: ISO }) {
  const s = useStore(), c = s.days[date]?.checkin ?? {}
  return <Sheet open={open} onClose={onClose} title="How are you arriving?"><p className="dim">Tap what fits and skip the rest.</p>
    {['energy', 'mood', 'stress', 'hunger', 'sleep', 'soreness'].map(k => <Scale key={k} id={k} value={c[k]} onChange={v => day(date, d => { const n = d.checkin ??= {}; if (v == null) delete n[k]; else n[k] = v })} />)}
    <Button wide onClick={onClose}>Done</Button></Sheet>
}

export default function Today() {
  const s = useStore(), date = useToday(), st = s.settings
  const [check, setCheck] = useState(false), [move, setMove] = useState<PlanEntry | null>(null)
  useEffect(() => { document.title = 'Today · Bloom' }, [])
  const p = progress(st.start, date), wd = weekday(date), plan = plannedFor(s, date), main = plan[0], t = main ? template(s, main.template) : null
  const log = s.days[date], done = main && doneFor(s, main), sum = weekSummary(s, date), info = weekInfo(p.week)
  const open = p.started ? openWorkouts(s, date)[0] : undefined
  const next = nextGym(s, date), hr = hourNow(), hi = hr < 5 || hr >= 18 ? 'Bonsoir' : 'Bonjour'
  const slot = assessmentSlots(st.start, date).filter(a => a.date <= date && diffDays(a.date, date) <= 10 && !s.assessments.some(x => x.slot === a.id)).at(-1)
  const checks = Object.keys(log?.checkin ?? {}).length, habits = s.habits.filter(h => h.on), doneN = habits.filter(h => habitDone(s, date, h)).length
  const low = (log?.checkin?.energy ?? 5) <= 2 || (log?.checkin?.soreness ?? 1) >= 4 || (log?.checkin?.stress ?? 1) >= 5
  const cap = setAdvice(s, date).cap
  const mins = t && t.kind === 'training' && cap ? Math.min(t.mins, Math.max(15, Math.round(estimate(buildItems(t, { cap })) / 300) * 5)) : t?.mins
  const line = wd === 7 ? LINES[6] : p.interlude ? 'Ninety days. Take that in.' : done ? 'You showed up for yourself today.' : LINES[wd - 1]

  let hero
  if (s.active) hero = <><p>In progress</p><h2>{s.active.title}</h2><p>Everything you logged is saved. Carry on when you’re ready.</p><Button kind="light" wide onClick={() => go('/workout')}>Resume my session</Button></>
  else if (!p.started) hero = <><p>{p.until === 1 ? 'Tomorrow' : `In ${p.until} days`}</p><h2>Your first week begins {fmt(st.start, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p>Nothing to prove before then. A little preparation makes day one easy.</p><Button kind="light" wide onClick={() => go('/me/homes')}>Pack my gym bag</Button><div className="hrow"><button onClick={() => go('/train/session/gentle')}>Try a gentle session early</button></div></>
  else if (t && done) hero = <><p>Done for today</p><h2>{t.kind === 'training' ? 'All done. Enjoy the rest.' : 'Lovely, unhurried work.'}</h2><p>{done.title} · {done.mins} minutes, and every one of them counted.</p><Button kind="light" wide onClick={() => go('/me/garden')}>Visit my garden</Button></>
  else if (wd === 7 && t?.kind === 'rest') hero = <><h2>Your Sunday reset 🌿</h2><p>A moment to celebrate everything you did this week.</p>{reviewDue(s, date) ? <Button kind="light" wide onClick={() => go('/me/review')}>Review my week</Button> : <Button kind="light" wide onClick={() => go('/me/review')}>Read my review</Button>}<div className="hrow"><button onClick={() => honourRest(date)}>{log?.rested ? '✓ Rest day taken' : 'Count today as rest'}</button></div></>
  else if (t?.kind === 'rest') hero = <><p>Today</p><h2>{t.title}</h2><p>Rest is part of the programme. This is where the work settles in.</p><Button kind="light" wide onClick={() => honourRest(date)}>{log?.rested ? 'Rest day taken' : 'Take my rest day'}</Button><div className="hrow"><button onClick={() => go('/me/relax')}>Two minutes to breathe</button></div></>
  else if (t?.kind === 'free') hero = <><p>Today, if you like</p><h2>{t.title}</h2><p>{t.focus}.</p><Button kind="light" wide onClick={() => go('/train/log')}>Log something I enjoyed</Button><div className="hrow"><button onClick={() => honourRest(date)}>{log?.rested ? '✓ Rest day taken' : 'I’d rather rest'}</button></div></>
  else if (t) hero = <><p>{t.kind === 'recovery' ? 'Today, gently' : `Today at ${st.time}`}</p><h2>{t.title}</h2><p>{mins} minutes · {t.focus}</p>
    <Button kind="light" wide onClick={() => go(`/train/session/${t.id}/${main.from}`)}>{t.kind === 'recovery' ? 'Start today’s session' : 'Let’s move'}</Button>
    <div className="hrow">{t.kind === 'training' ? <button onClick={() => go(`/train/session/express/${main.from}`)}>I only have 20 minutes</button> : <button onClick={() => honourRest(date)}>{log?.rested ? '✓ Rest day taken' : 'I need rest today'}</button>}<button onClick={() => setMove(main)}>Another day</button></div></>

  return <div className="page">
    <header><div className="hello"><div className="grow txt"><p className="dim small">{fmt(date)}</p><h1>{hi}{st.name && <><br />{st.name}</>}{!p.started || wd !== 1 || done ? '' : ' ☀️'}</h1><p className="it" style={{ fontSize: '1.12rem' }}>{line}</p></div>
      <button className="comp" aria-label="Open my garden" onClick={() => go('/me/garden')}><Companion state={s} size={176} /></button></div>
      <section className="hero"><svg className="deco" viewBox="0 0 200 200" width="190" aria-hidden><path d="M100 190 C96 130 110 70 100 12 M100 60 C70 58 50 40 46 14 C76 16 96 32 100 60 M101 92 C134 90 156 70 160 42 C128 46 106 62 101 92 M100 124 C68 122 44 104 38 76 C72 78 94 94 100 124 M100 154 C134 152 158 132 164 104 C130 108 106 124 100 154" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></svg>{hero}</section></header>

    {p.started && <button className="between" style={{ minHeight: 44 }} onClick={() => go('/me/journey')}><span><b>Day {p.day}</b> <span className="dim">· {p.interlude ? 'Celebration week' : `Week ${p.cw}${p.cycle > 1 ? `, cycle ${p.cycle}` : ''} · ${PHASES[p.phase - 1].name}`}</span></span><Map size={19} className="dim" /></button>}

    {low && t?.kind === 'training' && !done && !s.active && <div className="note lilac flex"><Moon size={20} style={{ flex: 'none' }} /><div className="grow">You’re running low today. A lighter session, or rest, is a good choice.<br /><button className="link" onClick={() => go(`/train/session/gentle/${main.from}`)}>See the low-energy session</button></div></div>}
    {open && !s.active && <Card tone="plain"><div className="between"><span className="grow small"><b>{template(s, open.template).title}</b> from {DAYS[weekday(open.date) - 1]} is still open, if you’d like it.</span><Button kind="soft" className="sm" onClick={() => setMove(open)}>Choose</Button></div></Card>}

    <div className="cols"><div>
      {p.started && <Card><div className="between"><h2>This week</h2><span><span className="big">{Math.min(sum.done.length, sum.goal)}/{sum.goal}</span> <span className="dim small">{sum.done.length > sum.goal ? `+${sum.done.length - sum.goal} more` : 'workouts'}</span></span></div>
        <div className="week">{sum.days.map((d, i) => {
          const pl = plannedFor(s, d), tr = d >= st.start && pl.some(x => isTraining(s, x.template)), w = s.workouts.some(x => x.date === d), rd = !w && s.days[d]?.rested
          return <button key={d} className={d === date ? 'now' : ''} onClick={() => go('/train/day/' + d)} aria-label={`${fmt(d)}: ${w ? 'session done' : rd ? 'rested' : template(s, pl[0]?.template ?? 'rest').title}`}>{DAYS[i][0]}<span className={`wd ${w ? 'd' : rd ? 'rd' : tr ? 't' : 'r'}`}>{w ? <Tick size={15} strokeWidth={3} /> : rd ? <Moon size={14} /> : tr ? <Dumbbell size={13} /> : ''}</span></button>
        })}</div></Card>}
      {!p.started && <Card className="list"><Row icon={<Ruler size={19} />} title="Note your starting point" sub="Optional. Measurements, photos, or a few words" onClick={() => go('/progress/entry/baseline')} right={s.assessments.some(a => a.slot === 'baseline') ? <Tick size={20} /> : undefined} /><Row icon={<Bell size={19} />} title="Choose gentle reminders" sub="Add your sessions to your calendar" onClick={() => go('/me/reminders')} /><Row icon={<LeafI size={19} />} title="Set your smoke-free date" sub="Every day so far counts" onClick={() => go('/me/smoke')} right={s.smoke.quit ? <Tick size={20} /> : undefined} /><Row icon={<Flower2 size={19} />} title="See the twelve weeks" sub="A flower for every one" onClick={() => go('/me/journey')} /></Card>}
      {isIOS() && !standalone() && <div className="note">For daily use, tap Share in Safari, then <b>Add to Home Screen</b>, and open Bloom from there. The Home Screen app keeps its own separate storage, so do this before logging anything.</div>}
      <Card tone="lilac"><button className="between" onClick={() => setCheck(true)}><span className="grow"><h2>How are you arriving?</h2><span className="rs mt">{checks ? Object.entries(log!.checkin!).slice(0, 3).map(([k, v]) => `${SCALES[k].name.split(' ')[0]}: ${SCALES[k].words[v - 1].toLowerCase()}`).join(' · ') : 'An optional twenty-second check-in'}</span></span><span className="tag" style={{ background: 'var(--card)' }}>{checks ? 'Edit' : 'Check in'}</span></button></Card>
      <Card><Head right={<span className="dim small">{doneN} of {habits.length}</span>}>Small good things</Head><div>{habits.map(h => <Check key={h.id} on={habitDone(s, date, h)} onChange={() => toggleHabit(date, h)}>{h.name}</Check>)}{!habits.length && <p className="dim">No habits on your list.</p>}</div><button className="link" onClick={() => go('/me/habits')}>Edit my habits</button></Card>
    </div><div>
      <Card><div className="flex"><WaterGlass v={waterOf(log) / waterTarget(s, log)} size={76} /><div className="grow stack s"><h2>Water</h2><p className="dim small num-t">{Math.round(waterOf(log) / 10) / 100} of {waterTarget(s, log) / 1000} litres</p><div className="flex" style={{ gap: 8 }}><Button kind="soft" className="sm" onClick={() => addWater(date, 250)}>+ 250 ml</Button><Button kind="soft" className="sm" onClick={() => addWater(date, 500)}>+ 500</Button>{!!log?.water?.length && <button className="icon" aria-label="Undo last drink" onClick={() => day(date, d => { d.water?.pop() })}><Undo2 size={18} /></button>}</div></div></div></Card>
      {slot && <Card tone="peach"><h2>{slot.label}</h2><p>A page for your journal: measurements, a photo, or just a few words. All optional.</p><Button kind="soft" onClick={() => go('/progress/entry/' + slot.id)}>Open the page</Button></Card>}
      {wd !== 7 && wd <= 2 && p.started && diffDays(st.start, mondayOf(date)) > 0 && !s.reviews.some(r => r.week === mondayOf(new Date(Date.parse(date) - 7 * 864e5).toISOString().slice(0, 10))) && <Card tone="peach"><h2>Last week, looking back</h2><p>There’s still time for your weekly reflection.</p><Button kind="soft" onClick={() => go('/me/review/last')}>Review last week</Button></Card>}
      {next && <Card className="list"><Row icon={<CalendarDays size={19} />} title={`Next gym session: ${relDay(next.date, date)}`} sub={<>{template(s, next.template).title} · {st.time}{st.gym.name && ` · ${st.gym.name}`}</>} onClick={() => go('/train/day/' + next.date)} /><Row icon={<BriefcaseBusiness size={19} />} title={log?.bag && log.bag.length >= s.bagItems.length && s.bagItems.length ? 'Gym bag is ready' : 'Gym bag ready?'} sub="A one-minute checklist" onClick={() => go('/me/homes')} />{st.gym.open && <Row icon={<Clock size={19} />} title={`Open to you ${st.gym.open}–${st.gym.close}`} sub={st.gym.membership || 'Your gym access hours'} />}</Card>}
      {p.started && <Card tone="sage"><button className="flex" onClick={() => go('/me/journey')}><Specimen id={info.bloom} size={92} /><span className="grow"><span className="small dim">{p.interlude ? 'Celebration week' : phaseMonth(st.start, p.week)}</span><h2>{info.theme}</h2><span className="rs mt">{info.line}</span></span></button></Card>}
    </div></div>
    <CheckinSheet open={check} onClose={() => setCheck(false)} date={date} />
    <MoveSheet plan={move} onClose={() => setMove(null)} />
  </div>
}
