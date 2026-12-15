import { Flag, iso } from './Flag'
import { motion } from 'motion/react'
import { states, type Ticket } from '../../backend/shared/model'
import { Count, labels, num, show } from './ui'
import { dots, Rows } from './Dashboard'
import { Elf } from './Elf'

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
  return (
    <section className="fin" aria-label="Reportes">
      <motion.div className="finTop" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Elf pose="peek" className="peekSide" />
        <div className="finHead">
          <div className="finHero">
            <span className="finLabel">Regalos solicitados</span>
            <strong className="bigNum">
              <Count value={units} />
              <sup>unidades</sup>
            </strong>
          </div>
          <dl className="finStats">
            {[
              ['Solicitudes', num(data.length)],
              ['Países', num(countries.length)],
              ['Ciudades', num(cities)],
              ['Edad promedio', age.toFixed(1).replace('.', ','), 'años'],
            ].map(([k, v, unit]) => (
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
          <h2 className="finTitle">Estados de entrega</h2>
          <Rows
            rows={states.map((s, i) => {
              const n = data.filter((g) => g.estado_entrega === s).length
              return {
                label: labels[i],
                value: num(n),
                note: (data.length ? Math.round((n / data.length) * 100) : 0) + '%',
                dot: dots[i],
              }
            })}
          />
        </article>
        <article className="finBlock">
          <h2 className="finTitle">Regalos más pedidos</h2>
          <Rows rows={gifts.map(([k, n]) => ({ label: show(k), value: num(n) }))} />
        </article>
      </div>
    </section>
  )
}
