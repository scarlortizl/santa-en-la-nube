import { randomUUID, createHash } from 'node:crypto'
import { type Incident } from '../shared/model'
import { pair, pack, snapshot, decode, validate } from '../shared/integrity'
import { Conflict, type Store } from '../shared/store'
export async function detect(store: Store, id: string): Promise<Incident | undefined> {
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
  try {
    await store.commit([
      ['live', id, live],
      ['trusted', id, ref],
      ['log', 'open/' + id, null, pack(incident)],
    ])
  } catch (e) {
    if (e instanceof Conflict) {
      const current = (await pair(store, id)).log
      if (current) return JSON.parse(current)
    }
    throw e
  }
  return incident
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
