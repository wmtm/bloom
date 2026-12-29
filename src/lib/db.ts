import type { State } from './types'
// IndexedDB holds everything. A copy of the (photo-free) state is also written synchronously to
// localStorage, so the very last tap survives even if the browser is killed mid-write.
const MIRROR = 'bloom.mirror'
let dbp: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  return dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open('bloom', 1)
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos') }
    r.onsuccess = () => { r.result.onclose = () => { dbp = null }; res(r.result) }
    r.onerror = () => { dbp = null; rej(r.error) }
  })
}
async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => {
    const tx = db.transaction(store, mode), rq = fn(tx.objectStore(store))
    tx.oncomplete = () => res((rq ? rq.result : undefined) as T)
    tx.onerror = tx.onabort = () => rej(tx.error)
  })
}
export async function loadState(): Promise<State | null> {
  let a: State | null = null, b: State | null = null
  try { a = (await run<State>('kv', 'readonly', s => s.get('state'))) ?? null } catch { /* fall back to the mirror */ }
  try { b = JSON.parse(localStorage.getItem(MIRROR) ?? 'null') } catch { /* unreadable mirror is ignored */ }
  return a && b ? (b.rev > a.rev ? b : a) : a ?? b
}
export function saveState(s: State): Promise<unknown> {
  let mirrored = true
  try { localStorage.setItem(MIRROR, JSON.stringify(s)) } catch { mirrored = false; try { localStorage.removeItem(MIRROR) } catch { /* storage blocked */ } }
  return run('kv', 'readwrite', st => { st.put(s, 'state') }).catch(e => { if (!mirrored) throw e })
}

export interface StoredPhoto { type: string; data: ArrayBuffer; iv?: Uint8Array<ArrayBuffer> }
export interface Lock { salt: Uint8Array<ArrayBuffer>; iv: Uint8Array<ArrayBuffer>; check: ArrayBuffer }
export const putPhoto = (id: string, p: StoredPhoto) => run('photos', 'readwrite', s => { s.put(p, id) })
export const getPhoto = (id: string) => run<StoredPhoto | undefined>('photos', 'readonly', s => s.get(id))
export const delPhoto = (id: string) => run('photos', 'readwrite', s => { s.delete(id) })
export const photoIds = () => run<IDBValidKey[]>('photos', 'readonly', s => s.getAllKeys())
export const getLock = () => run<Lock | undefined>('kv', 'readonly', s => s.get('lock'))
/** Swap every photo and the lock record in one transaction: it all happens, or none of it does. */
export async function rewrite(photos: [string, StoredPhoto][], lock: Lock | null) {
  const db = await open()
  return new Promise<void>((res, rej) => {
    const tx = db.transaction(['photos', 'kv'], 'readwrite')
    for (const [id, p] of photos) tx.objectStore('photos').put(p, id)
    if (lock) tx.objectStore('kv').put(lock, 'lock'); else tx.objectStore('kv').delete('lock')
    tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error)
  })
}
/** Replace everything at once when restoring a backup. */
export async function replaceAll(s: State, photos: [string, StoredPhoto][] | null) {
  const db = await open()
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(['photos', 'kv'], 'readwrite')
    if (photos) { tx.objectStore('photos').clear(); tx.objectStore('kv').delete('lock'); for (const [id, p] of photos) tx.objectStore('photos').put(p, id) }
    tx.objectStore('kv').put(s, 'state')
    tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error)
  })
  try { localStorage.setItem(MIRROR, JSON.stringify(s)) } catch { localStorage.removeItem(MIRROR) }
}
export async function wipe() {
  const db = await open()
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(['photos', 'kv'], 'readwrite')
    tx.objectStore('photos').clear(); tx.objectStore('kv').clear()
    tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error)
  })
  localStorage.removeItem(MIRROR)
}
