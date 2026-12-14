import { randomUUID, createHash } from 'node:crypto'
import { type Incident } from '../shared/model'
import { pair, pack, snapshot, decode, validate } from '../shared/integrity'
import { Conflict, type Store } from '../shared/store'
import { archived, alert } from '../shared/archive'
// Compara la Confiable con la última versión del archivo inmutable en S3.
// Si la versión de la Confiable aún está en la Outbox (pendiente de archivar), se acepta.
export async function verifyReference(store: Store, id: string) {
  // Orden importante: primero la Outbox y después S3 (la Archivista escribe en S3 antes de borrar la Outbox).
  const [ref] = await store.read([['trusted', id]])
  let v = 0
  try {
    v = JSON.parse(ref ?? '').v
  } catch {}
  if (v && (await store.read([['outbox', id + '#' + v]]))[0] === ref) return null
  const copy = await archived(id)
  if (copy === null || copy === ref) return null
  return copy
}
async function open(store: Store, incident: Incident, live: string | null, ref: string | null) {
  try {
    await store.commit([
      ['live', incident.id, live],
      ['trusted', incident.id, ref],
      ['log', 'open/' + incident.id, null, pack(incident)],
    ])
  } catch (e) {
    if (e instanceof Conflict) {
      const [current] = await store.read([['log', 'open/' + incident.id]])
      if (current) return JSON.parse(current) as Incident
    }
    throw e
  }
  await alert(
    'Guardian: ' + incident.kind + ' en ' + incident.id,
    `Solicitud ${incident.id}\nTipo: ${incident.kind}\nDetectado: ${incident.detected}\n` +
      `SHA-256 esperado: ${incident.expected.hash}\nSHA-256 observado: ${incident.observed ?? 'registro eliminado'}`,
  )
  return incident
}
export async function detect(store: Store, id: string): Promise<Incident | undefined> {
  const copy = await verifyReference(store, id)
  if (copy !== null) {
    const [live, ref, log] = await store.read([
      ['live', id],
      ['trusted', id],
      ['log', 'open/' + id],
    ])
    if (log) return JSON.parse(log)
    const actual = decode(live)
    return open(
      store,
      {
        id,
        key: randomUUID(),
        kind: 'Referencia comprometida',
        source: 'S3',
        detected: new Date().toISOString(),
        actual,
        expected: JSON.parse(copy),
        observed: actual ? snapshot(id, actual.data, actual.v).hash : null,
      },
      live,
      ref,
    )
  }
  const { live, ref, log, trusted } = await pair(store, id)
  if (!trusted.data || ref === live) return
  if (log) return JSON.parse(log)
  const actual = decode(live)
  const incident: Incident = {
    id,
    key: randomUUID(),
    kind: live === null ? 'Eliminación' : 'Modificación',
    detected: new Date().toISOString(),
    actual,
    expected: trusted,
    observed: actual ? snapshot(id, actual.data, actual.v).hash : null,
  }
  return open(store, incident, live, ref)
}
export async function audit(store: Store) {
  const [trusted, live] = await Promise.all([store.list('trusted'), store.list('live')])
  const expected = new Map<string, string>()
  for (const [id, ref] of trusted) if (validate(id, ref).data) expected.set(id, ref)
  const issues: string[] = []
  for (const id of new Set([...expected.keys(), ...live.keys()])) {
    if (expected.get(id) === live.get(id)) continue
    issues.push(id)
    if (expected.has(id)) await detect(store, id)
  }
  const digest = (map: Map<string, string>) =>
    createHash('sha256')
      .update(pack([...map.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))))
      .digest('hex')
  return {
    count: issues.length,
    issues,
    total: expected.size,
    expected: digest(expected),
    observed: digest(live),
    at: new Date().toISOString(),
  }
}
// Auditoría profunda (EventBridge Scheduler): Operativa vs Confiable y Confiable vs S3.
export async function deepAudit(store: Store) {
  const ids = [...(await store.list('trusted')).keys()]
  const compromised: string[] = []
  for (let i = 0; i < ids.length; i += 25)
    await Promise.all(
      ids.slice(i, i + 25).map(async (id) => {
        if ((await verifyReference(store, id)) !== null) {
          compromised.push(id)
          await detect(store, id)
        }
      }),
    )
  let result
  try {
    result = { ...(await audit(store)), compromised }
  } catch {
    result = { count: compromised.length, issues: compromised, compromised }
  }
  if (result.count || compromised.length)
    await alert(
      'Auditoría Guardian: ' + (result.count + compromised.length) + ' hallazgos',
      JSON.stringify(result, null, 2),
    )
  return result
}
