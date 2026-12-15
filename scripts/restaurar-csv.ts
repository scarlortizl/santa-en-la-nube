/* Devuelve las solicitudes al dataset oficial (CSV) con cambios autorizados de la propia app.
   Uso: npm run restaurar-csv                 → simulación (solo lista lo que cambiaría)
        npm run restaurar-csv -- --aplicar    → aplica los cambios
   Opciones: --csv <ruta> (por defecto .local/dataset.csv), --incluir-nuevas (da de baja las solicitudes que no están en el CSV).
   Destino: DynamoDB si están definidas LIVE_TABLE, TRUSTED_TABLE y OUTBOX_TABLE; si no, la base SQLite local. */
import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { gift, states, type Gift } from '../backend/shared/model'
import { decode } from '../backend/shared/integrity'
import { execute } from '../backend/operations'
import type { Store } from '../backend/shared/store'

const args = process.argv.slice(2)
const apply = args.includes('--aplicar')
const dropNew = args.includes('--incluir-nuevas')
const file = args.includes('--csv') ? args[args.indexOf('--csv') + 1] : '.local/dataset.csv'
if (!existsSync(file)) throw Error(`No encuentro el CSV oficial en ${file}.`)

let store: Store
if (process.env.LIVE_TABLE) {
  if (!process.env.TRUSTED_TABLE || !process.env.OUTBOX_TABLE) throw Error('Define LIVE_TABLE, TRUSTED_TABLE y OUTBOX_TABLE.')
  const { DynamoStore } = await import('../backend/shared/dynamo')
  store = new DynamoStore()
} else {
  const { LocalStore } = await import('../backend/shared/sqlite')
  store = new LocalStore(process.env.DB_PATH || '.local/taller.sqlite')
}
const session = { source: 'Restauración CSV', actor: 'restaurar-csv', simulation: false }

const rows = parse(readFileSync(file), { columns: true, skip_empty_lines: true, bom: true }) as Record<string, string>[]
const csv = new Map<string, Gift>()
for (const { id_solicitud: id, ...d } of rows)
  csv.set(id, gift.parse({ ...d, edad: Number(d.edad), cantidad: Number(d.cantidad) }))

const fields = Object.keys(gift.shape) as (keyof Gift)[]
const [trusted, log] = await Promise.all([store.list('trusted'), store.list('log')])
const open = new Set(
  [...log.values()].map((v) => JSON.parse(v) as { id: string; closed?: string }).filter((i) => !i.closed).map((i) => i.id),
)

type Plan = { id: string; op: 'edit' | 'remove'; v: number; data?: Gift; why: string }
const plan: Plan[] = []
const blocked: string[] = []
for (const [id, original] of csv) {
  const ref = decode(trusted.get(id) ?? null)
  if (!ref) {
    blocked.push(`${id}: no existe en la base (se carga con npm run seed).`)
    continue
  }
  if (!ref.data) {
    blocked.push(`${id}: está dado de baja; recupéralo desde Guardian o vuelve a cargarlo.`)
    continue
  }
  const diff = fields.filter((k) => String(ref.data![k]) !== String(original[k]))
  if (!diff.length) continue
  if (open.has(id)) {
    blocked.push(`${id}: tiene un incidente abierto; recupéralo primero en Guardian.`)
    continue
  }
  plan.push({
    id,
    op: 'edit',
    v: ref.v,
    data: original,
    why: diff.map((k) => `${k}: ${ref.data![k]} → ${original[k]}`).join(', '),
  })
}
const extra = [...trusted.keys()].filter((id) => !csv.has(id) && decode(trusted.get(id)!)?.data)
for (const id of extra)
  if (dropNew) plan.push({ id, op: 'remove', v: decode(trusted.get(id)!)!.v, why: 'no está en el CSV (baja)' })

console.log(`Destino: ${process.env.LIVE_TABLE ? 'AWS DynamoDB (' + process.env.LIVE_TABLE + ')' : 'base LOCAL (' + (process.env.DB_PATH || '.local/taller.sqlite') + ')'}`)
if (!trusted.size) {
  console.log('La base de destino está vacía. Para AWS define primero LIVE_TABLE, TRUSTED_TABLE, OUTBOX_TABLE y LOG_TABLE.')
  process.exit(1)
}
console.log(`CSV: ${csv.size} solicitudes · ${apply ? 'APLICANDO' : 'SIMULACIÓN'}`)
for (const p of plan) console.log(`  ${p.id} (v${p.v} → v${p.v + 1}) ${p.why}`)
if (!plan.length) console.log('  Nada que cambiar.')
for (const b of blocked.slice(0, 20)) console.log(`  ⚠ ${b}`)
if (blocked.length > 20) console.log(`  … y ${blocked.length - 20} más.`)
if (extra.length && !dropNew) console.log(`  ⚠ Solicitudes que no están en el CSV: ${extra.join(', ')} (usa --incluir-nuevas para darlas de baja).`)

if (apply) {
  let fail = 0
  for (const p of plan) {
    try {
      await execute(store, p.op === 'edit' ? { op: 'edit', id: p.id, v: p.v, data: p.data } : { op: 'remove', id: p.id, v: p.v }, session)
    } catch (e) {
      fail++
      console.log(`  ✗ ${p.id}: ${(e as Error).message}`)
    }
  }
  const after = await store.list('trusted')
  let diffs = 0
  const count: Record<string, number> = Object.fromEntries(states.map((s) => [s, 0]))
  for (const [id, original] of csv) {
    const d = decode(after.get(id) ?? null)?.data
    if (!d || fields.some((k) => String(d[k]) !== String(original[k]))) diffs++
    if (d) count[d.estado_entrega]++
  }
  console.log(`Aplicados ${plan.length - fail} de ${plan.length}. Diferencias con el CSV: ${diffs}.`)
  console.log('Estados:', states.map((s) => `${s} ${count[s]}`).join(' · '))
}
