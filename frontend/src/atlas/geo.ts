import type { Ticket } from '../../../backend/shared/model'
import places from './places.json'
import { norm, show } from '../format'
export type Point = { lat: number; lon: number }
export type Stop = {
  key: string
  label: string
  point?: Point
  id?: number
  tickets: Ticket[]
  code: string
  zone: string
}
export type Nation = Stop & { cities: Stop[] }
export type View = Point & { zoom: number }
export const world: View = { lat: 13, lon: -48, zoom: 1 }
export const rad = Math.PI / 180
export const shortest = (degrees: number) => (((degrees % 360) + 540) % 360) - 180
export const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high)
export const ease = (n: number) => {
  const t = clamp(n, 0, 1)
  return t * t * (3 - 2 * t)
}
const regions: Record<string, string> = {
  Sudamérica: 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE',
  Norteamérica: 'CA MX US GL BM PM',
  'Centroamérica y Caribe':
    'AG AI AW BB BL BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS NI PA PR SV SX TC TT VC VG VI',
  Europa:
    'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK',
  Asia: 'AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE',
  Oceanía: 'AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS',
  Antártida: 'AQ BV GS HM TF',
}
function zone(code: string) {
  return code
    ? (Object.entries(regions).find(([, list]) => list.split(' ').includes(code))?.[0] ?? 'África')
    : 'Sin ubicación'
}
const index = new Map<string, string>()
for (const [code, location] of Object.entries(places.countries)) {
  index.set(norm(location.name), code)
  index.set(norm(code), code)
}
for (const [key, c] of Object.entries({
  usa: 'US',
  eeuu: 'US',
  'estados unidos de america': 'US',
  uk: 'GB',
  brasil: 'BR',
  brazil: 'BR',
  france: 'FR',
  spain: 'ES',
}))
  index.set(key, c)
const key = (s: string) => norm(s.trim())
export const flag = (c: string) =>
  c ? String.fromCodePoint(...c.split('').map((a) => 127397 + a.charCodeAt(0))) : '—'

export function destinations(all: Ticket[]): Nation[] {
  const groups = new Map<string, Nation>()
  for (const ticket of all) {
    const g = ticket.ref.data!
    const code = index.get(key(g.pais)) ?? ''
    const location = places.countries[code as keyof typeof places.countries]
    const k = code || key(g.pais)
    let country = groups.get(k)
    if (!country) {
      country = {
        key: k,
        label: location?.name ?? show(g.pais),
        code,
        zone: zone(code),
        id: location?.id,
        point: location,
        cities: [],
        tickets: [],
      }
      groups.set(k, country)
    }
    country.tickets.push(ticket)
    const cityKey = k + '-' + key(g.ciudad)
    let city = country.cities.find((c) => c.key === cityKey)
    if (!city) {
      const point = places.cities.find((c) => c.code === code && key(c.name) === key(g.ciudad))
      city = { key: cityKey, label: point?.name ?? g.ciudad, point, code, zone: country.zone, tickets: [] }
      country.cities.push(city)
    }
    city.tickets.push(ticket)
  }
  const byCount = (a: Stop, b: Stop) =>
    b.tickets.length - a.tickets.length || a.label.localeCompare(b.label, 'es')
  for (const n of groups.values()) n.cities.sort(byCount)
  return [...groups.values()].sort(byCount)
}

// Rotación del planeta y proyección ortográfica. Z positiva mira a la cámara.
export function project(p: Point, v: View, height = 1) {
  const a = p.lat * rad,
    b = (p.lon - v.lon) * rad,
    c = v.lat * rad
  const x = Math.cos(a) * Math.sin(b) * height,
    y = Math.sin(a) * height,
    z = Math.cos(a) * Math.cos(b) * height
  return { x, y: z * Math.sin(c) - y * Math.cos(c), z: y * Math.sin(c) + z * Math.cos(c) }
}
export function unproject(x: number, y: number, v: View): Point | null {
  const sq = 1 - x * x - y * y
  if (sq < 0) return null
  const z = Math.sqrt(sq),
    c = v.lat * rad
  return {
    lat: Math.asin(clamp(z * Math.sin(c) - y * Math.cos(c), -1, 1)) / rad,
    lon: shortest(v.lon + Math.atan2(x, z * Math.cos(c) + y * Math.sin(c)) / rad),
  }
}
export function getView(stops: Stop[], nation?: Nation, city?: Stop, zone?: string): View {
  if (city?.point) return { ...city.point, zoom: 11 }
  if (!nation && !zone) return world
  const points = stops.flatMap((s) => (s.point ? [s.point] : []))
  const first = points[0]
  if (!first) return nation?.point ? { ...nation.point, zoom: 2 } : world
  const lats = points.map((p) => p.lat),
    lons = points.map((p) => shortest(p.lon - first.lon))
  const lat = (Math.min(...lats) + Math.max(...lats)) / 2
  const lon = shortest(first.lon + (Math.min(...lons) + Math.max(...lons)) / 2)
  const extent = Math.max(
    1,
    ...points.map((p) => Math.hypot(p.lat - lat, shortest(p.lon - lon) * Math.cos(lat * rad))),
  )
  return { lat, lon, zoom: clamp(32 / extent, 1.05, nation ? 9 : 2.1) }
}
// Trayectoria ilustrativa del polo a un destino. El arco se eleva sobre la esfera.
export function route(p: Point, t: number, angle: number) {
  const pos = { lat: 90 + (p.lat - 90) * t, lon: p.lon + angle * Math.sin(Math.PI * t) }
  return { ...pos, height: 1 + 0.21 * Math.sin(t * Math.PI) }
}
