import { createCanvas } from '@napi-rs/canvas'
import { geoCentroid, geoEquirectangular, geoPath, geoArea } from 'd3-geo'
import { feature } from 'topojson-client'
import { fromFile } from 'geotiff'
import countries from 'i18n-iso-countries'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const data = (name) => JSON.parse(readFileSync(name, 'utf8'))
const atlas = data('node_modules/world-atlas/countries-50m.json')
const paths = feature(atlas, atlas.objects.countries).features
const cities = data('node_modules/cities.json/cities.json')
const names = data('places.json')
const display = new Intl.DisplayNames('es', { type: 'region' })
const home = {
  AR: [-64, -33],
  CL: [-72.4, -30],
  EC: [-78.5, -1.45],
  VE: [-66.4, 7.3],
  MX: [-102, 23],
  ES: [-3.7, 40.3],
  FR: [2.2, 46.9],
  CO: [-74, 5],
  BR: [-50.5, -12.7],
  UY: [-55.8, -32.3],
  BO: [-64.8, -17],
  PE: [-75, -10],
}
const info = {}
for (const [index, f] of paths.entries()) {
  const code = countries.numericToAlpha2(f.id)
  if (!code) continue
  const g = f.geometry
  const biggest =
    g.type === 'MultiPolygon'
      ? g.coordinates
          .map((coordinates) => ({ type: 'Polygon', coordinates }))
          .sort((a, b) => geoArea(b) - geoArea(a))[0]
      : g
  const [lon, lat] = home[code] || geoCentroid(biggest)
  info[code] = { id: index + 1, name: display.of(code), lon: +lon.toFixed(3), lat: +lat.toFixed(3) }
}
const destinations = []
for (const [code, list] of Object.entries(names))
  for (const name of list.split('|')) {
    const c = cities.filter((p) => p.name === name && p.country === code)[
      ['Monterrey', 'Cusco'].includes(name) ? 1 : 0
    ]
    destinations.push({
      code,
      name:
        {
          'Santa Cruz de la Sierra': 'Santa Cruz',
          'Mexico City': 'Ciudad de México',
          Paris: 'París',
          Marseille: 'Marsella',
        }[name] || name,
      lon: +(+c.lng).toFixed(4),
      lat: +(+c.lat).toFixed(4),
    })
  }
const out = '../../frontend/src/atlas/'
writeFileSync(out + 'places.json', JSON.stringify({ countries: info, cities: destinations }) + '\n')
// Los contornos se vuelven a proyectar al ampliar el país. Conservamos los
// vértices del litoral y las fronteras a una precisión de una centésima de grado.
const outlines = {}
for (const code of Object.keys(names)) {
  const g = paths[info[code].id - 1].geometry
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  outlines[code] = polygons
    .map(([ring]) => {
      const decimated = []
      for (const [x, y] of ring) {
        const prev = decimated.at(-1)
        if (prev && Math.hypot(prev[0] - x, prev[1] - y) < 0.055) continue
        decimated.push([x, y])
      }
      return decimated.flatMap((pair) => pair.map((n) => Math.round(n * 100)))
    })
    .filter((r) => r.length > 6)
}
writeFileSync(out + 'outlines.json', JSON.stringify(outlines) + '\n')
const w = 6144,
  h = w / 2
const canvas = createCanvas(w, h),
  ctx = canvas.getContext('2d')
const project = geoEquirectangular()
  .translate([w / 2, h / 2])
  .scale(w / (2 * Math.PI))
const path = geoPath(project, ctx)
ctx.fillStyle = 'black'
ctx.fillRect(0, 0, w, h)
for (const [index, f] of paths.entries()) {
  ctx.fillStyle = `rgb(${index + 1},${index + 1},${index + 1})`
  ctx.beginPath()
  path(f)
  ctx.fill()
}
const ids = ctx.getImageData(0, 0, w, h).data
const key = createCanvas(3072, 1536),
  kg = key.getContext('2d')
kg.imageSmoothingEnabled = false
kg.drawImage(canvas, 0, 0, 3072, 1536)
writeFileSync('nations.png', key.toBuffer('image/png'))
execFileSync('cwebp', ['-quiet', '-lossless', 'nations.png', '-o', out + 'nations.webp'])
const geo = await fromFile(process.argv[2] || 'SR_50M.tif')
const relief = await (
  await geo.getImage()
).readRasters({ width: w, height: h, interleave: true, resampleMethod: 'bilinear' })
let seed = 4938
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const noise = Float32Array.from({ length: 65536 }, () => rand() - 0.5)
function fb(x, y) {
  let l = Math.floor(x),
    b = Math.floor(y)
  const a = (l & 255) | ((b & 255) << 8),
    c = (l & 255) | (((b + 1) & 255) << 8)
  const u = x - l,
    v = y - b
  return (
    (noise[a] * (1 - u) + noise[(a + 1) & 65535] * u) * (1 - v) +
    (noise[c] * (1 - u) + noise[(c + 1) & 65535] * u) * v
  )
}
const image = ctx.createImageData(w, h),
  rgb = image.data
for (let y = 0; y < h; y++) {
  const lat = Math.abs(y / h - 0.5) * 180
  for (let x = 0; x < w; x++) {
    const k = y * w + x,
      i = k * 4,
      id = ids[i]
    const cloud =
      fb(x / 170, y / 160) * 0.5 +
      fb(x / 60, y / 60) * 0.34 +
      fb(x / 22, y / 18) * 0.26 +
      fb(x / 8, y / 7) * 0.18
    const snow = Math.min(1, Math.max(0, (lat + cloud * 12 - 58) / 17))
    const grain = (rand() - 0.5) * 17
    let r, g, b
    if (id) {
      const weight = cloud * 82 + grain + Math.max(-67, Math.min(67, (relief[k] - 206) * 2.15))
      const tint = ((id % 9) - 4) * 3
      const desert = (1 - Math.min(1, Math.abs(lat - 24) / 13)) * (x > w * 0.46 && x < w * 0.81 ? 1 : 0.05)
      r = 42 + weight + tint + desert * 78
      g = 126 + weight + tint * 0.6 + desert * 11
      b = 108 + weight * 0.76 - desert * 24
      if (
        (ids[i - 4] !== id || ids[i + 4] !== id || ids[i - w * 4] !== id || ids[i + w * 4] !== id) &&
        y < h - 2
      ) {
        const coast = !ids[i - 4] || !ids[i + 4] || !ids[i - w * 4] || !ids[i + w * 4]
        r += coast ? 78 : 40
        g += coast ? 78 : 29
        b += coast ? 60 : 10
      }
    } else {
      const weight = cloud * 48 + grain * 0.55
      r = 10 + weight * 0.5
      g = 60 + weight
      b = 88 + weight * 1.35
      if (x > 12 && x < w - 12 && y > 12 && y < h - 12) {
        for (const d of [1, 3, 6, 11]) {
          if (ids[i - d * 4] || ids[i + d * 4] || ids[i - w * d * 4] || ids[i + w * d * 4]) {
            g += 67 / d ** 0.55
            b += 50 / d ** 0.55
            break
          }
        }
      }
    }
    const ice = id ? snow : snow * 0.32
    rgb[i] = r * (1 - ice) + (201 + grain + cloud * 70) * ice
    rgb[i + 1] = g * (1 - ice) + (225 + grain + cloud * 55) * ice
    rgb[i + 2] = b * (1 - ice) + (218 + grain + cloud * 40) * ice
    rgb[i + 3] = 255
  }
}
ctx.putImageData(image, 0, 0)
// Estrellas de luz en torno a localidades, sin datos de destinatarios.
for (const p of cities) {
  if (rand() > 0.17) continue
  const x = (+p.lng / 360 + 0.5) * w,
    y = (0.5 - +p.lat / 180) * h
  const r = 0.65 + rand() ** 4 * 2.6
  ctx.fillStyle = 'rgba(255,206,116,' + (0.35 + r * 0.11) + ')'
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}
writeFileSync('map.png', canvas.toBuffer('image/png'))
execFileSync('cwebp', ['-quiet', '-q', '82', 'map.png', '-o', out + 'earth.webp'])
console.log(destinations.length, paths.length, Object.keys(info).length)
