import stops from './stops.json'
import photos from './postcards.json'
import { norm } from '../format'
import type { Drop } from './routes'

// Only public landmarks are mapped, never a recipient's address.
type Source = { id: number; author: string; license: string; href: string; title: string }
const photosByPlace: Record<string, Source> = photos
export function postcard(city: string, place: string) {
  return photosByPlace[city + '/' + place]
}
export function incidentStop(city: string, id: string) {
  const label = Object.keys(stops).find((key) => norm(key) === norm(city))
  if (!label) return
  const places = stops[label as keyof typeof stops]
  const point = places[Number(id.slice(4)) % places.length]
  if (point) return { city: label, point }
}
// Center a square of live World Imagery tiles on the landmark. Do not cache imagery for export.
export function aerialTiles(point: Drop, z = 18) {
  const n = 2 ** z
  const x = (n * (point.lon + 180)) / 360
  const y = (n * (1 - Math.asinh(Math.tan((point.lat * Math.PI) / 180)) / Math.PI)) / 2
  const a = Math.round(x) - 2,
    b = Math.round(y) - 2
  return Array.from({ length: 16 }, (_, i) => {
    const col = a + (i % 4),
      row = b + Math.floor(i / 4)
    return {
      x: col - x,
      y: row - y,
      src:
        'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
        z +
        '/' +
        row +
        '/' +
        col +
        '?blankTile=false',
    }
  })
}
