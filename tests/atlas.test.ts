import test from 'node:test'
import assert from 'node:assert/strict'
import { destinations, getView, project, route, shortest, unproject, world } from '../frontend/src/atlas/geo'
import places from '../frontend/src/atlas/places.json'
import type { Ticket } from '../backend/shared/model'

function order(pais: string, ciudad: string, id: string): Ticket {
  return {
    id,
    problem: false,
    live: null,
    ref: {
      hash: '',
      v: 1,
      data: {
        pais,
        ciudad,
        nombre: 'Nina',
        apellido: 'Paz',
        edad: 6,
        regalo: 'Libro',
        cantidad: 1,
        fecha_solicitud: '2026-12-01',
        estado_entrega: 'Pendiente',
      },
    },
  }
}
test('agrupa los pedidos autorizados y conserva ciudades sin coordenadas', () => {
  const groups = destinations([
    order('Mexico', 'Monterrey', 'NAV-0001'),
    order('México', 'monterrey', 'NAV-0002'),
    order('México', 'Inventada', 'NAV-0003'),
    order('Desconocido', 'Otra', 'NAV-0004'),
  ])
  assert.equal(groups.length, 2)
  const [mx, unknown] = groups
  assert.equal(mx.zone, 'Norteamérica')
  assert.equal(mx.cities.length, 2)
  assert.equal(mx.cities[0].tickets.length, 2)
  assert.equal(mx.cities[1].point, undefined)
  assert.equal(unknown.point, undefined)
  assert.equal(unknown.zone, 'Sin ubicación')
})
test('la cámara encuadra todas las ciudades del catálogo al acercarse a su país', () => {
  const nations = destinations(places.cities.map((c, i) => order(c.code, c.name, String(i))))
  for (const n of nations) {
    const target = getView(n.cities, n)
    for (const c of n.cities) {
      assert.ok(c.point)
      const p = project(c.point, target)
      assert.ok(p.z > 0 && Math.max(Math.abs(p.x), Math.abs(p.y)) * target.zoom < 0.9, c.label)
      const launch = route(c.point, 0, 16),
        arrival = route(c.point, 1, 16)
      assert.equal(launch.lat, 90)
      assert.ok(route(c.point, 0.5, 16).height > 1)
      assert.ok(Math.abs(arrival.lon - c.point.lon) < 1e-8 && Math.abs(arrival.lat - c.point.lat) < 1e-8)
      assert.equal(arrival.height, 1)
    }
  }
})
test('la proyección y el toque coinciden incluso al cruzar el meridiano 180°', () => {
  for (const v of [world, { lon: 179, lat: -15, zoom: 2 }, { lon: -55, lat: 79, zoom: 1 }]) {
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const x = i / 10,
          y = j / 10
        const point = unproject(x, y, v)
        if (x * x + y * y > 1.0001) {
          assert.equal(point, null)
          continue
        }
        if (!point) {
          assert.ok(x * x + y * y > 0.9999)
          continue
        }
        const p = project(point, v)
        assert.ok(Math.abs(x - p.x) < 1e-7 && Math.abs(y - p.y) < 1e-7)
      }
  }
  assert.equal(shortest(-358), 2)
})

import { dropFor, locations, startTrip } from '../frontend/src/atlas/routes'
import localTiles from '../frontend/src/atlas/localTiles.json'
import { existsSync } from 'node:fs'
test('cada destino tiene puntos públicos, cartografía local y un recorrido estable por ID', () => {
  const orders = places.cities.map((c, i) => order(c.code, c.name, 'NAV-' + String(i + 1).padStart(4, '0')))
  const nations = destinations(orders)
  let total = 0
  for (const n of nations)
    for (const c of n.cities) {
      const [t] = c.tickets
      assert.equal(startTrip(nations, t.id)?.city, c.key)
      assert.ok(locations(c).length >= 2)
      const before = dropFor(c, t)
      t.ref.data!.nombre = 'Otro nombre'
      assert.equal(dropFor(c, t), before)
      for (const point of locations(c)) {
        total++
        const n = 2 ** 14
        const x = Math.floor(((point.lon + 180) / 360) * n)
        const y = Math.floor(((1 - Math.asinh(Math.tan((point.lat * Math.PI) / 180)) / Math.PI) / 2) * n)
        const tile = '14-' + x + '-' + y
        assert.ok(
          localTiles.includes(tile) && existsSync('frontend/public/ciudades/' + tile + '.pbf.gz'),
          point.name,
        )
      }
    }
  assert.ok(total >= 200)
})

import { cityArt, setting } from '../frontend/src/atlas/cityProfiles'
import stops from '../frontend/src/atlas/stops.json'
test('todas las ciudades tienen una maqueta y cada parada conserva su propia variante', () => {
  assert.deepEqual(Object.keys(cityArt).sort(), Object.keys(stops).sort())
  for (const [city, points] of Object.entries(stops)) {
    const scenes = points.map((p) => setting(city, p.name))
    assert.equal(new Set(scenes.map((s) => s.variant)).size, points.length)
    assert.equal(new Set(scenes.map((s) => s.seed)).size, 1)
  }
})

import { aerialTiles, postcard, incidentStop } from '../frontend/src/atlas/views'
test('las 210 paradas comparten la ubicación entre la entrega y Guardian y tienen fotografía o vista aérea', () => {
  let count = 0
  for (const [city, points] of Object.entries(stops)) {
    for (const [index, point] of points.entries()) {
      count++
      const event = incidentStop(city, 'NAV-' + String(points.length + index).padStart(4, '0'))
      assert.deepEqual(event?.point, point)
      const source = postcard(city, point.name)
      if (source) {
        assert.ok(source.author && source.title && source.license)
        assert.ok(existsSync('frontend/public/paradas/' + source.id + '.webp'))
      }
      const tiles = aerialTiles(point)
      assert.equal(new Set(tiles.map((t) => t.src)).size, 16)
      assert.ok(tiles.every((t) => t.src.match(/\/tile\/18\/\d+\/\d+\?blankTile=false$/)))
      assert.ok(tiles[0].x <= -1.5 && tiles[0].y <= -1.5 && tiles[15].x >= 0.5 && tiles[15].y >= 0.5)
    }
  }
  assert.equal(count, 210)
  assert.equal(postcard('Guayaquil', 'Parque Seminario').id, 164933484)
})
