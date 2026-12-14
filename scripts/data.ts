import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { gift, states } from '../backend/shared/model'
import { snapshot, pack } from '../backend/shared/integrity'
import type { Change, Store } from '../backend/shared/store'
function samples() {
  const names = [
    'Luna',
    'Martín',
    'Nina',
    'Thiago',
    'Clara',
    'Samuel',
    'Amalia',
    'Pedro',
    'Luz',
    'Manuel',
    'Inés',
  ]
  const cities = [
    ['Quito', 'Ecuador'],
    ['Madrid', 'España'],
    ['Lima', 'Perú'],
    ['Bogotá', 'Colombia'],
    ['Buenos Aires', 'Argentina'],
    ['Santiago', 'Chile'],
  ]
  return Array.from({ length: 120 }, (_, i) => ({
    id_solicitud: 'NAV-' + String(i + 1).padStart(4, '0'),
    nombre: names[i % 11],
    apellido: ['Paz', 'Ríos', 'Reyes', 'Vega', 'Cruz', 'Romero', 'Torres'][i % 7],
    edad: 4 + (i % 11),
    pais: cities[i % 6][1],
    ciudad:
      i % 6 === 0
        ? ['Quito', 'Manta', 'Cuenca', 'Guayaquil', 'Guayaquil'][Math.floor(i / 6) % 5]
        : cities[i % 6][0],
    regalo: ['Bicicleta', 'Rompecabezas', 'Libro', 'Peluche', 'Triciclo', 'Patines', 'Guitarra', 'Mochila'][
      i % 8
    ],
    cantidad: 1,
    fecha_solicitud: '2026-12-01',
    estado_entrega: states[(i + 2) % 5],
  }))
}
export async function seed(store: Store, file = '.local/dataset.csv') {
  const official = existsSync(file)
  const rows = official
    ? parse(readFileSync(file), { columns: true, skip_empty_lines: true, bom: true })
    : samples()
  const existing = await store.list('trusted')
  const changes: Change[] = []
  const ids = new Set()
  for (const { id_solicitud: id, ...data } of rows as Array<Record<string, any>>) {
    if (!/^NAV-\d{4,9}$/.test(id) || ids.has(id)) throw Error('Identificador inválido o repetido')
    ids.add(id)
    const value = pack(
      snapshot(id, gift.parse({ ...data, edad: Number(data.edad), cantidad: Number(data.cantidad) }), 1),
    )
    if (!existing.has(id))
      changes.push(
        ['live', id, null, value],
        ['trusted', id, null, value],
        ['outbox', id + '#1', null, value],
      )
  }
  for (let i = 0; i < changes.length; i += 99) await store.commit(changes.slice(i, i + 99))
  return official ? 'CSV' : 'Muestra'
}
