import { action, states, type Board, type Incident, type Ticket } from '../shared/model'
import { type Store, type Change, Conflict, Invalid } from '../shared/store'
import { validate, decode, snapshot, pack, pair } from '../shared/integrity'
import { detect, audit } from '../guardian'
import { restore } from '../recovery'
export type Session = { source: string; simulation: boolean; actor: string }
export async function getBoard(store: Store, session: Session): Promise<Board> {
  const [live, trusted, log] = await Promise.all([
    store.list('live'),
    store.list('trusted'),
    store.list('log'),
  ])
  const tickets: Ticket[] = []
  for (const [id, raw] of trusted) {
    let ref
    try {
      ref = validate(id, raw)
    } catch {
      ref = decode(raw)
      if (!ref) continue
    }
    if (!ref.data) continue
    const body = live.get(id) ?? null
    tickets.push({ id, ref, live: decode(body), problem: raw !== body })
  }
  return {
    ...session,
    tickets: tickets.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
    incidents: [...log.values()]
      .map((v) => JSON.parse(v) as Incident)
      .sort((a, b) => b.detected.localeCompare(a.detected)),
  }
}
async function assertClean(store: Store, id: string, v: number) {
  const { live, ref, trusted, log } = await pair(store, id)
  if (!trusted.data || trusted.v !== v) throw new Conflict()
  if (ref !== live || log) {
    await detect(store, id)
    throw new Conflict('Despacho bloqueado por Guardian. Recupera la solicitud antes de continuar.')
  }
  return { live, ref, data: trusted.data }
}
export async function execute(store: Store, input: unknown, s: Session) {
  const parsed = action.safeParse(input)
  if (!parsed.success) throw new Invalid('Revisa los datos obligatorios, las cantidades y la fecha.')
  const a = parsed.data
  if (a.op === 'restore') return restore(store, a.id, a.key, s.actor)
  if (a.op === 'audit') return audit(store)
  if (a.op === 'review') {
    const [raw] = await store.read([['log', a.key]])
    if (!raw) throw new Conflict()
    const item: Incident = JSON.parse(raw)
    if (!item.closed || !item.verified) throw new Conflict()
    if (item.reviewed) return item
    const reviewed = { ...item, reviewed: new Date().toISOString(), reviewer: s.actor }
    await store.commit([['log', a.key, raw, pack(reviewed)]])
    return reviewed
  }
  if (a.op === 'simulate') {
    if (!s.simulation) throw new Invalid('Simulación desactivada.')
    if (new Set(a.targets.map((t) => t.id)).size !== a.targets.length)
      throw new Invalid('Usa solicitudes distintas.')
    const changes: Change[] = []
    for (const { id, v, kind } of a.targets) {
      const { live, data, ref } = await assertClean(store, id, v)
      const changed = {
        ...JSON.parse(live!),
        data: { ...data, regalo: data.regalo === 'Carbón' ? 'Caja vacía' : 'Carbón' },
      }
      changes.push(['trusted', id, ref], ['live', id, live, kind === 'modify' ? pack(changed) : null])
    }
    await store.commit(changes)
    // Mismo detector que usa el stream. No dependemos de su latencia para la demo.
    const incidents = await Promise.all(a.targets.map((t) => detect(store, t.id)))
    if (a.auto)
      for (const entry of incidents) if (entry) await restore(store, entry.id, entry.key, 'Guardian')
    return { incidents }
  }
  if (a.op === 'create') {
    const codes = await store.list('trusted')
    const id =
      'NAV-' + String(1 + Math.max(0, ...[...codes.keys()].map((k) => Number(k.slice(4))))).padStart(4, '0')
    const next = pack(snapshot(id, a.data, 1))
    await store.commit([
      ['live', id, null, next],
      ['trusted', id, null, next],
      ['outbox', id + '#1', null, next],
    ])
    return { id }
  }
  const { id, v } = a
  const { data, live, ref } = await assertClean(store, id, v)
  const nextState = states[states.indexOf(data.estado_entrega) + 1]
  if (a.op === 'advance' && !nextState) throw new Invalid('El regalo ya se entregó.')
  const next = pack(
    snapshot(
      id,
      a.op === 'remove' ? null : a.op === 'advance' ? { ...data, estado_entrega: nextState } : a.data,
      v + 1,
    ),
  )
  await store.commit([
    ['live', id, live, a.op === 'remove' ? null : next],
    ['trusted', id, ref, next],
    ['log', 'open/' + id, null],
    ['outbox', id + '#' + (v + 1), null, next],
  ])
  return { id }
}
export function failure(err: unknown) {
  if (err instanceof Conflict) return { status: 409, error: err.message }
  if (err instanceof Invalid || err instanceof SyntaxError)
    return { status: 400, error: 'Revisa los datos enviados. ' + (err instanceof Invalid ? err.message : '') }
  console.error(err instanceof Error ? err.name : 'Error interno')
  return { status: 500, error: 'No se completó la operación. Inténtalo de nuevo.' }
}
