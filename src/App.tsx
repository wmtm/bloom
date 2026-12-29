import { BookHeart, Dumbbell, Salad, Sprout, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Plant } from './components/Botany'
import { Button, Card, Field, go, useRoute } from './components/ui'
import { isISO } from './lib/date'
import { stageOf, total } from './lib/garden'
import { tick } from './lib/reminders'
import { dismissMoment, update, useMoments, useSaveError, useStore, useToast } from './lib/store'
import { settle } from './lib/workout'
import * as Me from './screens/Me'
import MeHome from './screens/Me'
import Nourish, { Ideas } from './screens/Nourish'
import Progress, { Entry, Photos } from './screens/Progress'
import Today from './screens/Today'
import Train, { Custom, DayPage, ExercisePage, HistoryPage, Library, LogPage, Preview, RecordPage, SwimPage } from './screens/Train'
import Workout from './screens/Workout'

const NAV = [['', 'Today', Sun], ['train', 'Train', Dumbbell], ['nourish', 'Nourish', Salad], ['progress', 'Progress', BookHeart], ['me', 'Me', Sprout]] as const

function screen(r: string[]) {
  const [a = '', b, c, d] = r, k = r.join('/')
  if (a === 'train') switch (b) {
    case undefined: return <Train />
    case 'session': return <Preview key={k} id={c} from={d} />
    case 'day': return <DayPage key={k} d={c} />
    case 'library': return <Library />
    case 'ex': return <ExercisePage key={k} id={c} />
    case 'history': return c ? <RecordPage key={k} id={c} /> : <HistoryPage />
    case 'log': return <LogPage key={k} d={c} />
    case 'swim': return <SwimPage />
    case 'custom': return <Custom key={k} id={c} />
  }
  if (a === 'nourish') return b === 'ideas' ? <Ideas /> : <Nourish />
  if (a === 'progress') return b === 'entry' ? <Entry key={k} id={c} /> : b === 'photos' ? <Photos /> : <Progress />
  if (a === 'me') switch (b) {
    case 'garden': return <Me.GardenPage />
    case 'achievements': return <Me.Achievements />
    case 'journey': return <Me.Journey />
    case 'habits': return <Me.Habits />
    case 'relax': return <Me.Relax />
    case 'homes': return <Me.Homes />
    case 'supplements': return <Me.Supplements />
    case 'cycle': return <Me.Cycle />
    case 'smoke': return <Me.Smoke />
    case 'review': return <Me.ReviewPage key={k} last={c === 'last'} />
    case 'reminders': return <Me.Reminders />
    case 'settings': return <Me.SettingsPage />
    case 'data': return <Me.Data />
    default: return <MeHome />
  }
  return <Today />
}

function Moment() {
  const m = useMoments()[0], s = useStore(), r = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (m && r.current && !r.current.open) r.current.showModal() }, [m])
  if (!m) return null
  const col = ['#E8BBA6', '#C5B8D9', '#789780', '#B97C68', '#E9BE5F']
  return <dialog ref={r} className="moment" aria-labelledby="mt" onCancel={e => { e.preventDefault(); dismissMoment() }}>{m.kind !== 'unlock' && Array.from({ length: 26 }, (_, i) => <i key={m.id + i} className="conf" style={{ left: `${(i * 37) % 100}%`, background: col[i % 5], animationDelay: `${(i % 9) * .13}s`, '--dx': `${(i % 7 - 3) * 24}px` } as React.CSSProperties} />)}<div><svg viewBox="-75 -165 150 175" height="190" aria-hidden><Plant stage={Math.max(m.kind === 'badge' ? 6 : 1, stageOf(total(s)))} /></svg><p className="dim">{m.kind === 'badge' ? 'Achievement' : m.kind === 'smoke' ? 'Smoke-free milestone' : 'Your garden'}</p><h2 id="mt">{m.title}</h2><p>{m.text}</p><Button onClick={dismissMoment} autoFocus>Lovely</Button></div></dialog>
}

function Welcome() {
  const [name, setName] = useState(''), [start, setStart] = useState('2027-01-04')
  return <main className="welcome"><svg viewBox="-75 -150 150 155" height="170" aria-hidden style={{ alignSelf: 'flex-start', marginLeft: -20 }}><Plant stage={8} /></svg><div><h1>Bloom</h1><p className="it" style={{ fontSize: '1.4rem' }}>Becoming me again.</p></div><p className="dim">Consistency over perfection. Everything you write here stays on this device.</p>
    <Card tone="sage"><h2>Have your profile file?</h2><p className="small">Open it to set everything up in one tap. A Bloom backup works here too.</p><Me.FileIn label="Open my file" kind="primary" /></Card>
    <form className="card" onSubmit={e => { e.preventDefault(); update(s => { s.settings.name = name.trim(); if (isISO(start)) s.settings.start = start; s.ready = true }) }}><h2>Or start here</h2><Field label="What should I call you?">{f => <input id={f} value={name} maxLength={40} autoComplete="given-name" onChange={e => setName(e.target.value)} />}</Field><Field label="When would you like to begin?" hint="A Monday works best. You can change it any time.">{f => <input id={f} type="date" value={start} onChange={e => setStart(e.target.value)} />}</Field><Button type="submit" kind="soft" wide disabled={!isISO(start)}>Begin</Button></form></main>
}

export default function App() {
  const s = useStore(), r = useRoute(), toast = useToast(), bad = useSaveError(), top = r[0] ?? '', busy = useMoments().length > 0
  const { needRefresh: [fresh], updateServiceWorker } = useRegisterSW()
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)'), f = () => { const d = s.settings.theme === 'dark' || (s.settings.theme === 'auto' && mq.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#1A211D' : '#F8F5EF') }
    f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f)
  }, [s.settings.theme])
  useEffect(() => { settle(); const go1 = () => { if (document.visibilityState === 'visible') { settle(); void tick() } }; go1(); const t = setInterval(() => void tick(), 60e3); document.addEventListener('visibilitychange', go1); return () => { clearInterval(t); document.removeEventListener('visibilitychange', go1) } }, [])
  const extras = <>{toast && !busy && <div className="toast" role="status">{toast.text}{toast.undo && <button onClick={() => { toast.undo!() }}>Undo</button>}</div>}{bad && <div className="toast" role="alert">Your device storage is full or blocked, so changes aren’t being saved. Free up space or export a backup.</div>}</>
  if (!s.ready) return <><Welcome />{extras}</>
  if (top === 'workout') return <><Workout />{extras}<Moment /></>
  return <><main className={`app ${r.length === 0 ? 'wide' : ''}`}>{fresh && !s.active && <div className="note sage between" style={{ marginBottom: 12 }}><span>A new version of Bloom is ready.</span><button className="link" onClick={() => void updateServiceWorker(true)}>Refresh</button></div>}{screen(r)}</main>
    <nav className="nav" aria-label="Main">{NAV.map(([id, n, I]) => <a key={id} href={'#/' + id} aria-current={top === id ? 'page' : undefined} onClick={e => { e.preventDefault(); go('/' + id) }}><I size={23} strokeWidth={1.9} />{n}</a>)}</nav>{extras}<Moment /></>
}
