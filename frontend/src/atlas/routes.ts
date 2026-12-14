import type { Ticket } from '../../../backend/shared/model'
import type { Stop, Point } from './geo'
import catalog from './stops.json'
export type Drop = Point & { name: string }
export function locations(city: Stop): Drop[] {
  return catalog[city.label as keyof typeof catalog] ?? []
}
// Un punto público por pedido, reproducible y ajeno al nombre y la edad.
export function dropFor(city: Stop, t: Ticket) {
  const options = locations(city)
  return options[Number(t.id.slice(4)) % options.length]
}
export function startTrip(countries: import('./geo').Nation[], id: string) {
  for (const n of countries)
    for (const c of n.cities)
      if (c.tickets.some((t) => t.id === id))
        return {
          nation: n.key,
          city: c.key,
          ticket: id,
          zone: '',
          action: c.point ? ('fly' as const) : ('explore' as const),
          serial: 0,
        }
}
