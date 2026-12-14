import { createHash } from 'node:crypto'
import { type Gift, type Snapshot, gift } from './model'
import { Conflict, type Store } from './store'
export function snapshot(id: string, data: Gift | null, v: number): Snapshot {
  const normalized = data === null ? null : gift.parse(data)
  const hash = createHash('sha256')
    .update(JSON.stringify([id, v, normalized]))
    .digest('hex')
  return { v, data: normalized, hash }
}
export const pack = JSON.stringify
export function validate(id: string, raw: string | null) {
  if (raw)
    try {
      const r = JSON.parse(raw) as Snapshot
      if (Number.isSafeInteger(r.v) && r.v > 0 && pack(snapshot(id, r.data, r.v)) === raw) return r
    } catch {}
  throw new Conflict(
    'Referencia inválida para ' + id + '. Operación bloqueada hasta revisar la copia autorizada.',
  )
}
export function decode(raw: string | null): Snapshot | null {
  if (!raw) return null
  try {
    const r = JSON.parse(raw)
    return { v: r.v, hash: r.hash, data: gift.parse(r.data) }
  } catch {
    return null
  }
}
export async function pair(store: Store, id: string) {
  const [live, ref, log] = await store.read([
    ['live', id],
    ['trusted', id],
    ['log', 'open/' + id],
  ])
  const trusted = validate(id, ref)
  return { live, ref, log, trusted }
}
