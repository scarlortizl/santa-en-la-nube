import test from 'node:test'
import assert from 'node:assert/strict'
import { LocalStore } from '../backend/shared/sqlite'
import { execute, getBoard } from '../backend/operations'
import { Conflict, Invalid } from '../backend/shared/store'
import { snapshot, validate } from '../backend/shared/integrity'
import { detect } from '../backend/guardian'
import { seed } from '../scripts/data'
const s = { actor: 'elfo', simulation: true, source: 'test' }
const id = 'NAV-0001',
  second = 'NAV-0002'
async function setup(t: import('node:test').TestContext) {
  const store = new LocalStore(':memory:')
  t.after(() => store.db.close())
  await seed(store, 'tests/muestra-interna')
  const run = (a: unknown) => execute(store, a, s)
  const board = () => getBoard(store, s)
  const data = (await board()).tickets[0].ref.data!
  return { store, run, board, data }
}
const simulate = {
  op: 'simulate',
  targets: [
    { id, v: 1, kind: 'modify' },
    { id: second, v: 1, kind: 'delete' },
  ],
}
test('recupera v2 y la fila eliminada sin modificar al resto', async (t) => {
  const { run, board, data, store } = await setup(t)
  await run({ op: 'edit', id, v: 1, data: { ...data, cantidad: 2 } })
  const before = await store.list('live')
  await run({ ...simulate, targets: [{ id, v: 2, kind: 'modify' }, simulate.targets[1]] })
  const broken = await board()
  assert.equal(broken.incidents.length, 2)
  assert.equal(broken.tickets[0].live!.hash, broken.tickets[0].ref.hash)
  assert.equal(broken.tickets[0].problem, true)
  assert.equal(broken.tickets[1].live, null)
  await assert.rejects(run({ op: 'advance', id, v: 2 }), /bloqueado/)
  await assert.rejects(run({ op: 'edit', id, v: 2, data }), Conflict)
  for (const item of broken.incidents) {
    const action = { op: 'restore', key: item.key, id: item.id }
    const first = await run(action)
    assert.deepEqual(await run(action), first)
    await detect(store, item.id)
  }
  assert.deepEqual(await store.list('live'), before)
  const done = await board()
  assert.equal(done.incidents.length, 2)
  assert(
    done.incidents.every(
      (e) => e.by === 'elfo' && e.verified === e.expected.hash && e.observed !== e.verified,
    ),
  )
  assert.equal(done.tickets[0].live!.data!.cantidad, 2)
  await run({ op: 'advance', id, v: 2 })
  assert.equal((await board()).tickets[0].live!.data!.estado_entrega, 'Enviado')
})
test('una edición atrasada no puede sobrescribir cambios simultáneos', async (t) => {
  const { run, data, board } = await setup(t)
  const results = await Promise.allSettled(
    [1, 2].map((cantidad) => run({ op: 'edit', id, v: 1, data: { ...data, cantidad } })),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal((await board()).tickets[0].ref.v, 2)
  await assert.rejects(run({ op: 'remove', id, v: 1 }), Conflict)
})
test('la baja registrada no se resucita y no se recicla el identificador', async (t) => {
  const { store, run, board, data } = await setup(t)
  const newId = ((await run({ op: 'create', data })) as { id: string }).id
  await run({ op: 'remove', id: newId, v: 1 })
  assert.equal(await detect(store, newId), undefined)
  assert.equal((await board()).tickets.length, 120)
  assert.notEqual(((await run({ op: 'create', data })) as { id: string }).id, newId)
})
test('eventos repetidos conservan un incidente y las decisiones antiguas no se reutilizan', async (t) => {
  const { store, run, board } = await setup(t)
  await run(simulate)
  const a = await detect(store, id)
  await run({ op: 'audit' })
  assert.equal((await board()).incidents.length, 2)
  const action = { op: 'restore', key: a!.key, id }
  await run(action)
  await run({ ...simulate, targets: [simulate.targets[0]] })
  await assert.rejects(run(action), Conflict)
})
test('referencia corrupta detiene la escritura', async (t) => {
  const { store, run, data } = await setup(t)
  const [r] = await store.read([['trusted', id]])
  await store.commit([['trusted', id, r, r!.replace('Bicicleta', 'Carbón')]])
  await assert.rejects(run({ op: 'edit', id, v: 1, data }), /Referencia inválida/)
  assert.equal((await store.list('live')).get(id), r)
})
test('el simulador requiere permiso, valida todos los objetivos y nunca toca la referencia', async (t) => {
  const { store, run, board } = await setup(t)
  await assert.rejects(execute(store, simulate, { ...s, simulation: false }), Invalid)
  await assert.rejects(
    run({ ...simulate, targets: [simulate.targets[0], { ...simulate.targets[1], v: 3 }] }),
    Conflict,
  )
  assert.equal((await board()).tickets.filter((t) => t.problem).length, 0)
  const before = await store.list('trusted')
  await run(simulate)
  assert.deepEqual(await store.list('trusted'), before)
})
test('el servidor valida campos, fecha y cantidades', async (t) => {
  const { run, data } = await setup(t)
  for (const delta of [
    { v: 7 },
    { nombre: ' ' },
    { cantidad: -1 },
    { edad: 77 },
    { fecha_solicitud: '2026-02-31' },
  ]) {
    await assert.rejects(run({ op: 'create', data: { ...data, ...delta } }), Invalid)
  }
  assert.throws(() => validate(id, JSON.stringify(snapshot(second, data, 1))), Conflict)
})
test('el barrido detecta la ausencia sin depender de la lista operativa', async (t) => {
  const { run, store, board } = await setup(t)
  const [old] = await store.read([['live', second]])
  await store.commit([['live', second, old, null]])
  await run({ op: 'audit' })
  assert.equal((await board()).incidents[0].kind, 'Eliminación')
})

test('la autorreparación verificable admite revisión humana idempotente', async (t) => {
  const { board, run } = await setup(t)
  const first = await run({ op: 'audit' })
  await run({ ...simulate, auto: true })
  const after = await board()
  assert.equal(after.incidents.length, 2)
  assert(after.incidents.every((e) => e.by === 'Guardian' && e.closed && e.verified === e.expected.hash))
  const report = await run({ op: 'audit' })
  assert('expected' in first && 'observed' in report && first.expected === report.observed)
  const review = { op: 'review', key: after.incidents[0].key }
  const r = await run(review)
  assert('reviewer' in r && r.reviewer === 'elfo')
  assert.deepEqual(r, await run(review))
})
