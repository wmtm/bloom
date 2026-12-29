import { useEffect, useState } from 'react'
import * as db from './db'
// Photos never leave the device. With a passcode set they are encrypted with AES-GCM; the key exists
// only in memory while unlocked.
let key: CryptoKey | null = null
export const unlocked = () => key !== null
export const lockNow = () => { key = null }
export const isLocked = async () => !!(await db.getLock()) && !key
export const hasLock = async () => !!(await db.getLock())

async function derive(code: string, salt: Uint8Array<ArrayBuffer>) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n))
const seal = async (k: CryptoKey, data: ArrayBuffer) => { const iv = rnd(12); return { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, data) } }

export async function unlock(code: string): Promise<boolean> {
  const l = await db.getLock()
  if (!l) return true
  const k = await derive(code, l.salt)
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: l.iv }, k, l.check) } catch { return false }
  key = k
  return true
}
export async function setPasscode(code: string, ids: string[]) {
  const salt = rnd(16), k = await derive(code, salt)
  const out: [string, db.StoredPhoto][] = []
  for (const id of ids) { const p = await read(id); if (p) out.push([id, { type: p.type, ...(await seal(k, p.data)) }]) }
  const c = await seal(k, new TextEncoder().encode('bloom').buffer as ArrayBuffer)
  await db.rewrite(out, { salt, iv: c.iv, check: c.data })
  key = k
}
export async function removePasscode(ids: string[]) {
  const out: [string, db.StoredPhoto][] = []
  for (const id of ids) { const p = await read(id); if (p) out.push([id, p]) }
  await db.rewrite(out, null)
  key = null
}
export async function read(id: string): Promise<db.StoredPhoto | null> {
  const p = await db.getPhoto(id)
  if (!p) return null
  if (!p.iv) return p
  if (!key) throw new Error('locked')
  return { type: p.type, data: await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.iv }, key, p.data) }
}
/** Re-encoding through a canvas shrinks the file and strips camera metadata such as GPS location. */
export async function save(id: string, file: Blob, secret: boolean) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.86))
    if (!blob) throw new Error('encode')
    const data = await blob.arrayBuffer()
    if (secret && await db.getLock()) {
      if (!key) throw new Error('locked')
      await db.putPhoto(id, { type: 'image/jpeg', ...(await seal(key, data)) })
    } else await db.putPhoto(id, { type: 'image/jpeg', data })
  } finally { URL.revokeObjectURL(url) }
}
export function usePhoto(id: string | null, nonce = 0): string | null {
  const [url, set] = useState<string | null>(null)
  useEffect(() => {
    let live = true, u: string | null = null
    set(null)
    if (id) read(id).then(p => { if (p && live) { u = URL.createObjectURL(new Blob([p.data], { type: p.type })); set(u) } }).catch(() => { })
    return () => { live = false; if (u) URL.revokeObjectURL(u) }
  }, [id, nonce])
  return url
}
