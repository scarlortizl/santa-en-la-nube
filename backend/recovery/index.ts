import { type Incident } from '../shared/model'
import { pack, pair } from '../shared/integrity'
import { Conflict, type Store } from '../shared/store'
export async function restore(store: Store, id: string, key: string, actor: string) {
  const { live, ref, log, trusted } = await pair(store, id)
  if (!log) {
    const [done] = await store.read([['log', key]])
    if (done && JSON.parse(done).id === id) return JSON.parse(done) as Incident
    throw new Conflict()
  }
  const entry: Incident = JSON.parse(log)
  if (!trusted.data || entry.key !== key || pack(entry.expected) !== ref || live === ref) throw new Conflict()
  const record: Incident = { ...entry, closed: new Date().toISOString(), by: actor, verified: trusted.hash }
  // La copia exacta y el comprobante quedan en la misma transacción.
  await store.commit([
    ['trusted', id, ref],
    ['live', id, live, ref],
    ['log', 'open/' + id, log, null],
    ['log', key, null, pack(record)],
  ])
  const check = await pair(store, id)
  if (check.live !== ref || check.ref !== ref)
    throw new Conflict('Los datos volvieron a cambiar. Repite la verificación.')
  return record
}
