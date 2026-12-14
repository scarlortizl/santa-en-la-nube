import { type Incident } from '../shared/model'
import { pack, pair, validate } from '../shared/integrity'
import { Conflict, type Store } from '../shared/store'
export async function restore(store: Store, id: string, key: string, actor: string) {
  const [, , open] = await store.read([
    ['live', id],
    ['trusted', id],
    ['log', 'open/' + id],
  ])
  if (open && (JSON.parse(open) as Incident).source === 'S3')
    return restoreFromArchive(store, id, key, actor, open)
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
// Referencia comprometida: la copia de S3 reemplaza Operativa y Confiable. Solo con aprobación humana.
async function restoreFromArchive(store: Store, id: string, key: string, actor: string, log: string) {
  const entry: Incident = JSON.parse(log)
  if (entry.key !== key || actor === 'Guardian') throw new Conflict()
  const [live, ref] = await store.read([
    ['live', id],
    ['trusted', id],
  ])
  const target = pack(entry.expected)
  const good = validate(id, target)
  const record: Incident = { ...entry, closed: new Date().toISOString(), by: actor, verified: good.hash }
  await store.commit([
    ['trusted', id, ref, target],
    ['live', id, live, good.data ? target : null],
    ['log', 'open/' + id, log, null],
    ['log', key, null, pack(record)],
  ])
  return record
}
