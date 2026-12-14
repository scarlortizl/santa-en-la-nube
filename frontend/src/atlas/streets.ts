import {
  addProtocol,
  Map as StreetMap,
  type StyleSpecification,
  type LayerSpecification,
  type ExpressionSpecification,
} from 'maplibre-gl'
import localTiles from './localTiles.json'
import type { Drop } from './routes'
import 'maplibre-gl/dist/maplibre-gl.css'

let template: Promise<string> | undefined
const local = new Set(localTiles)
async function base() {
  const res = await fetch('https://tiles.openfreemap.org/planet', {
    signal: AbortSignal.timeout(5500),
    referrerPolicy: 'no-referrer',
  })
  const url = (await res.json()).tiles[0]
  if (!url?.startsWith('https://tiles.openfreemap.org/planet/'))
    throw Error('Origen de cartografía desconocido')
  return url as string
}
// El protocolo solo transmite coordenadas de teselas. Las referencias de pedido
// y las paradas del recorrido siempre se dibujan en el dispositivo.
addProtocol('trineo', async ({ url }, { signal }) => {
  const [z, x, y] = url.slice('trineo://'.length).split('/')
  const key = [z, x, y].join('-')
  if (local.has(key)) {
    const res = await fetch('/ciudades/' + key + '.pbf.gz', { signal })
    if (res.ok && res.body) {
      const bytes = await res.arrayBuffer()
      if (new Uint8Array(bytes)[0] !== 31) return { data: bytes }
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      return { data: await new Response(stream).arrayBuffer() }
    }
  }
  template ??= base().catch((e) => {
    template = undefined
    throw e
  })
  const path = (await template).replace('{z}', z).replace('{x}', x).replace('{y}', y)
  const result = await fetch(path, { signal, referrerPolicy: 'no-referrer' })
  if (!result.ok) throw Error('Cartografía no disponible')
  return { data: await result.arrayBuffer() }
})

const height: ExpressionSpecification = ['max', 5, ['*', 1.22, ['coalesce', ['get', 'render_height'], 6]]]
const source = 'city'
const land = (id: string, layer: string, color: string, kinds?: string[]): LayerSpecification => ({
  type: 'fill',
  id,
  source,
  'source-layer': layer,
  ...(kinds ? { filter: ['in', ['get', 'class'], ['literal', kinds]] as ExpressionSpecification } : {}),
  paint: { 'fill-color': color },
})
function roads(id: string, color: string, weight: number, main = false): LayerSpecification {
  return {
    id,
    type: 'line',
    source,
    'source-layer': 'transportation',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    filter: [
      'in',
      ['get', 'class'],
      [
        'literal',
        main
          ? ['trunk', 'motorway', 'primary', 'secondary', 'tertiary']
          : [
              'minor',
              'residential',
              'unclassified',
              'service',
              'street',
              'living_street',
              'path',
              'pedestrian',
              'track',
            ],
      ],
    ],
    paint: {
      'line-color': color,
      'line-width': [
        'interpolate',
        ['exponential', 1.8],
        ['zoom'],
        10,
        weight * 0.1,
        13,
        weight * 0.55,
        16,
        weight * 2.7,
        19,
        weight * 16,
      ],
    },
  }
}
function names(key: string, minimum: number, sz: number): LayerSpecification {
  const road = key === 'transportation_name'
  return {
    id: 'labels-' + key,
    type: 'symbol',
    source,
    'source-layer': key,
    minzoom: minimum,
    layout: {
      'symbol-placement': road ? 'line' : 'point',
      'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name'], ''],
      'text-size': sz,
      'text-font': ['Noto Sans Regular'],
      'text-padding': 6,
      'symbol-spacing': 300,
      'text-max-width': 9,
    },
    paint: {
      'text-color': road ? '#ddecea' : '#ffeecc',
      'text-halo-width': 1.6,
      'text-halo-color': '#042633',
      'text-opacity': road ? 0.88 : 1,
    },
  }
}
const sights: ExpressionSpecification = [
  'in',
  ['get', 'class'],
  [
    'literal',
    [
      'museum',
      'park',
      'attraction',
      'monument',
      'garden',
      'theatre',
      'viewpoint',
      'library',
      'fountain',
      'town_hall',
      'castle',
      'stadium',
    ],
  ],
]
const mainLanes: LayerSpecification = {
  id: 'lanes',
  type: 'line',
  source,
  'source-layer': 'transportation',
  minzoom: 16,
  filter: ['in', ['get', 'class'], ['literal', ['trunk', 'motorway', 'primary', 'secondary', 'tertiary']]],
  paint: {
    'line-color': '#fff3c1',
    'line-dasharray': [4, 4],
    'line-width': ['interpolate', ['linear'], ['zoom'], 16, 0.6, 19, 2],
  },
}
const style: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  light: { anchor: 'viewport', color: '#ffedd0', intensity: 0.47, position: [1.35, 205, 42] },
  sources: { city: { type: 'vector', tiles: ['trineo://{z}/{x}/{y}'], maxzoom: 14, minzoom: 0 } },
  layers: [
    { id: 'sky', type: 'background', paint: { 'background-color': '#153846' } },
    land('neighborhoods', 'landuse', '#214557', ['residential', 'commercial', 'retail']),
    land('woods', 'landcover', '#19615a', ['wood', 'grass', 'grassland', 'scrub']),
    land('park', 'landuse', '#1d7161', ['park', 'garden', 'pitch', 'recreation_ground', 'grass', 'cemetery']),
    land('green', 'park', '#206554'),
    land('water', 'water', '#073051'),
    {
      id: 'coast',
      type: 'line',
      source,
      'source-layer': 'water',
      paint: { 'line-color': '#31a7bc', 'line-width': 1.6 },
    },
    {
      id: 'canals',
      type: 'line',
      source,
      'source-layer': 'waterway',
      paint: { 'line-color': '#138496', 'line-width': 2 },
    },
    roads('minor-case', '#0b2a39', 1.95),
    roads('minor', '#689598', 1.2),
    roads('main-case', '#774730', 3.3, true),
    roads('main', '#e9ad60', 2.7, true),
    roads('main-light', '#a87543', 1.74, true),
    mainLanes,
    {
      id: 'transit',
      source,
      'source-layer': 'transportation',
      type: 'line',
      minzoom: 14,
      filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]],
      paint: { 'line-color': '#a5c4be', 'line-dasharray': [3, 2], 'line-width': 1.6, 'line-opacity': 0.75 },
    },
    {
      id: 'shadows',
      source,
      'source-layer': 'building',
      type: 'fill',
      minzoom: 15,
      paint: {
        'fill-color': '#092433',
        'fill-opacity': 0.69,
        'fill-translate': [-7, 6],
        'fill-translate-anchor': 'viewport',
      },
    },
    {
      id: 'footprints',
      type: 'fill',
      source,
      'source-layer': 'building',
      minzoom: 13,
      paint: { 'fill-color': '#316172', 'fill-outline-color': '#183c50' },
    },
    {
      id: 'walls',
      type: 'fill-extrusion',
      source,
      'source-layer': 'building',
      minzoom: 14,
      filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-height': height,
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-vertical-gradient': true,
        'fill-extrusion-pattern': 'lit-windows',
        'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 1],
      },
    },
    {
      id: 'roofs',
      type: 'fill-extrusion',
      source,
      'source-layer': 'building',
      minzoom: 14,
      filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-height': ['+', height, 0.55],
        'fill-extrusion-base': height,
        'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 1],
        'fill-extrusion-color': [
          'step',
          height,
          '#428895',
          6,
          '#669eac',
          10,
          '#6597ac',
          17,
          '#569da8',
          28,
          '#96aeba',
          50,
          '#e4c99a',
        ],
      },
    },
    {
      id: 'sites',
      type: 'circle',
      source,
      'source-layer': 'poi',
      filter: sights,
      minzoom: 15,
      paint: {
        'circle-radius': 3.1,
        'circle-color': '#f6d48b',
        'circle-stroke-width': 1.25,
        'circle-stroke-color': '#164054',
      },
    },
    {
      id: 'sites-name',
      type: 'symbol',
      source,
      'source-layer': 'poi',
      filter: sights,
      minzoom: 15.75,
      layout: {
        'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name'], ''],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
        'text-anchor': 'bottom',
        'text-offset': [0, -0.62],
        'text-max-width': 10,
        'text-padding': 10,
      },
      paint: { 'text-color': '#ffde98', 'text-halo-color': '#0c293b', 'text-halo-width': 1.8 },
    },
    names('place', 9, 14),
    names('transportation_name', 14, 11),
    names('water_name', 10, 12),
  ],
}
function windows() {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d')!
  ctx.fillStyle = '#31516a'
  ctx.fillRect(0, 0, 128, 128)
  for (let row = 0; row < 12; row++)
    for (let col = 0; col < 12; col++) {
      const k = (row * 2371 + col * 7237 + row * col * 217) % 137
      const x = (col * 128) / 12 + 2,
        y = (row * 128) / 12 + 2
      ctx.fillStyle = k < 45 ? '#ffe791' : k < 72 ? '#ffb550' : k < 92 ? '#73adbd' : '#15364d'
      ctx.fillRect(x, y, 6.4, 5.8)
      ctx.fillStyle = '#abcad84f'
      ctx.fillRect(x - 2, y + 7, 11, 1)
    }
  return ctx.getImageData(0, 0, 128, 128)
}
export function makeMap(el: HTMLElement, point: Drop) {
  const map = new StreetMap({
    container: el,
    style,
    center: [point.lon, point.lat],
    zoom: 15.1,
    bearing: 17,
    pitch: 40,
    minZoom: 7,
    maxZoom: 20,
    maxPitch: 72,
    pixelRatio: Math.min(1.65, devicePixelRatio),
    attributionControl: false,
    renderWorldCopies: false,
    fadeDuration: 140,
    canvasContextAttributes: { antialias: true },
  })
  map.on('styleimagemissing', (e) => {
    if (e.id === 'lit-windows' && !map.hasImage(e.id)) map.addImage(e.id, windows(), { pixelRatio: 2 })
  })
  return map
}
