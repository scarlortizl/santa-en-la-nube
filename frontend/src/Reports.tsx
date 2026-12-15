import { Flag, iso } from './Flag'
import { motion } from 'motion/react'
import { states, type Ticket } from '../../backend/shared/model'
import { Count, labels, num, show } from './ui'
import { Rows } from './Dashboard'
import { Elf } from './Elf'

const stateColors = ['#C9A35A', '#A8485A', '#7B1C25', '#4E1018', '#2A2420']
const dayLabel = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '')

/* Reportes en estilo minimalista, calculados sobre la versión autorizada de cada solicitud. */
export function Reports({ all, filter }: { all: Ticket[]; filter: (country: string) => void }) {
  const data = all.map((t) => t.ref.data!).filter(Boolean)
  const count = (key: (g: (typeof data)[number]) => string) => {
    const m = new Map<string, number>()
    for (const g of data) m.set(key(g), (m.get(key(g)) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }
  const countries = count((g) => g.pais)
  const gifts = count((g) => g.regalo).slice(0, 6)
  const cities = new Set(data.map((g) => g.pais + '|' + g.ciudad)).size
  const units = data.reduce((n, g) => n + g.cantidad, 0)
  const age = data.length ? data.reduce((n, g) => n + g.edad, 0) / data.length : 0
  const top = countries[0]?.[1] ?? 1
  const byState = states.map((s) => [s, data.filter((g) => g.estado_entrega === s).length] as const)
  const delivered = byState[4][1]
  const qty = data.map((g) => g.cantidad)
  const perCard = qty.length
    ? Math.min(...qty) === Math.max(...qty)
      ? `${Math.min(...qty)} ${Math.min(...qty) === 1 ? 'regalo' : 'regalos'}`
      : `${Math.min(...qty)} a ${Math.max(...qty)} regalos`
    : ''
  const peak = count((g) => g.fecha_solicitud)[0]
  return (
    <section className="fin" aria-label="Reportes">
      <motion.div className="finTop" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Elf pose="peek" className="peekSide" />
        <div className="finHead">
          <div className="finHero">
            <span className="finLabel">Regalos solicitados</span>
            <strong className="bigNum">
              <Count value={units} />
            </strong>
            <p className="finSub">
              en <b>{num(data.length)} solicitudes</b>
              {perCard && ` · ${perCard} por carta`}
            </p>
          </div>
          <dl className="finStats">
            {(
              [
                ['Países', num(countries.length)],
                ['Ciudades', num(cities)],
                ['Edad promedio', age.toFixed(1).replace('.', ','), 'años'],
                ['Día con más cartas', peak ? num(peak[1]) : '—', peak ? dayLabel(peak[0]) : ''],
              ] as [string, string, string?][]
            ).map(([k, v, unit]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {v}
                  {unit && <small>{unit}</small>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="stateStrip">
          <div className="stripHead">
            <h2 className="finTitle">Estado de entrega</h2>
            <span>
              <b>{num(delivered)}</b> de <b>{num(data.length)}</b> entregadas · faltan{' '}
              <b>{num(data.length - delivered)}</b> antes de Nochebuena
            </span>
          </div>
          <div className="stackBar" role="img" aria-label="Distribución por estado de entrega">
            {byState.map(([s, n], i) =>
              n ? <i key={s} style={{ flexGrow: n, background: stateColors[i] }} title={`${labels[i]}: ${n}`} /> : null,
            )}
          </div>
          <ul className="stackLegend">
            {byState.map(([s, n], i) => (
              <li key={s}>
                <span>
                  <i style={{ background: stateColors[i] }} />
                  {labels[i]}
                </span>
                <strong>
                  {num(n)}
                  <sup>{data.length ? Math.round((n / data.length) * 100) : 0}%</sup>
                </strong>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
      <div className="finBottom">
        <article className="finBlock countryCard">
          <div className="cardHead">
            <h2 className="finTitle">Solicitudes por país</h2>
            <span>
              {num(countries.length)} {countries.length === 1 ? 'país' : 'países'}
            </span>
          </div>
          <ul className="countryGrid">
            {countries.map(([k, n]) => (
              <li key={k}>
                <button onClick={() => filter(k)}>
                  <small className="isoCode">
                    <Flag name={k} />
                    {iso(k)}
                  </small>
                  <span className="countryName">
                    {show(k)}
                    <i style={{ width: (n / top) * 100 + '%' }} />
                  </span>
                  <b>{num(n)}</b>
                </button>
              </li>
            ))}
          </ul>
        </article>
        <article className="finBlock">
          <h2 className="finTitle">Regalos más pedidos</h2>
          <Rows rows={gifts.map(([k, n], i) => ({ rank: String(i + 1).padStart(2, '0'), label: show(k), value: num(n), unit: 'uds.' }))} />
        </article>
      </div>
    </section>
  )
}
