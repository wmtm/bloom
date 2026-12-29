import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { boot, get, update } from './lib/store'
import { mergeProfile } from './screens/Me'
import type { Settings } from './lib/types'

// Optional: a git-ignored src/personal.local.json is baked into *private* builds only.
const own = Object.values(import.meta.glob<{ settings: Partial<Settings> }>('./personal.local.json', { eager: true, import: 'default' }))[0]
void boot().catch(() => { /* storage unavailable: the app still opens, and the save warning appears */ }).then(() => {
  if (own && !get().ready) update(s => { mergeProfile(s.settings, own.settings); s.ready = true })
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
})
