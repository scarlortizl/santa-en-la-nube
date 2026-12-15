import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { states, type Ticket } from '../../backend/shared/model'
import { Count, IconArt, labels, num, show } from './ui'
import { Elf } from './Elf'

/* Resumen minimalista (estilo app financiera) con datos reales del tablero. */
export const dots = ['#c9a227', '#7b1c25', '#a8766f', '#6f6a64', '#2a2420']
const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const day = (iso: string) => {
  const [, m, d] = iso.split('-')
  return Number(d) + ' ' + months[Number(m) - 1]
}
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)

/* Curva suave (Catmull-Rom → Bézier) con punto en el máximo. */
export function LineChart({ points, label }: { points: { x: string; y: number }[]; label: string }) {
  const W = 560,
    H = 150,
    P = 10
  if (points.length < 2)
    return (
      <p className="chartEmpty" role="note">
        No hay suficientes días con solicitudes para dibujar la curva.
      </p>
    )
  const max = Math.max(1, ...points.map((p) => p.y))
  const xy = points.map((p, i) => [P + (i / (points.length - 1)) * (W - 2 * P), H - P - (p.y / max) * (H - 2 * P)])
  let d = `M${xy[0][0]},${xy[0][1]}`
  for (let i = 0; i < xy.length - 1; i++) {
    const p0 = xy[i - 1] ?? xy[i],
      p1 = xy[i],
      p2 = xy[i + 1],
      p3 = xy[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]},${Math.min(H - P, c1[1])} ${c2[0]},${Math.min(H - P, c2[1])} ${p2[0]},${p2[1]}`
  }
  const top = points.findIndex((p) => p.y === max)
  const mid = Math.floor((points.length - 1) / 2)
  return (
    <figure className="line" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} className="axis" />
        <path d={d} className="curve" />
      </svg>
      <span
        className="peak"
        style={{ left: (xy[top][0] / W) * 100 + '%', top: (xy[top][1] / H) * 100 + '%' }}
        title={`${points[top].x}: ${num(max)}`}
      />
      <figcaption>
        <span>{points[0].x}</span>
        <span>{points[mid].x}</span>
        <span>{points[points.length - 1].x}</span>
      </figcaption>
    </figure>
  )
}

export function Rows({
  rows,
}: {
  rows: { label: string; value: string; note?: string; unit?: string; rank?: string; pre?: string; dot?: string; onClick?: () => void }[]
}) {
  return (
    <ul className="rows">
      {rows.map((r) => (
        <li key={r.label}>
          <button onClick={r.onClick} disabled={!r.onClick}>
            <span>
              {r.rank && <small className="rowRank">{r.rank}</small>}
              {r.dot && <i style={{ background: r.dot }} />}
              {r.label}
            </span>
            <b>
              {r.pre && <em className="rowPre">{r.pre}</em>}
              {r.value}
              {r.unit && <small className="rowUnit">{r.unit}</small>}
              {r.note && <sup>{r.note}</sup>}
            </b>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function CredLink({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button className="credLink" onClick={onClick}>
      {children} <ArrowUpRight size={16} />
    </button>
  )
}

export function Dashboard({
  tickets,
  pending,
  incidents,
  motionOn,
  filter,
  guardian,
}: {
  tickets: Ticket[]
  pending: number
  incidents: number
  motionOn: boolean
  filter: (state: string, country?: string) => void
  guardian: () => void
}) {
  const [country, setCountry] = useState('')
  const countries = useMemo(() => [...new Set(tickets.map((t) => t.ref.data!.pais))].sort(), [tickets])
  const list = useMemo(
    () => tickets.filter((t) => !country || t.ref.data!.pais === country),
    [tickets, country],
  )
  const data = list.map((t) => t.ref.data!)
  const total = list.length
  const units = data.reduce((n, g) => n + g.cantidad, 0)
  const cities = new Set(data.map((g) => g.pais + '|' + g.ciudad)).size
  const nations = new Set(data.map((g) => g.pais)).size
  const by = states.map((s) => data.filter((g) => g.estado_entrega === s).length)
  const blocked = list.filter((t) => t.problem).length
  const series = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of list) {
      const f = t.ref.data!.fecha_solicitud
      map.set(f, (map.get(f) ?? 0) + 1)
    }
    const keys = [...map.keys()].sort()
    if (!keys.length) return []
    const out: { x: string; y: number }[] = []
    for (let d = keys[0]; d <= keys[keys.length - 1]; d = addDays(d, 1)) out.push({ x: day(d), y: map.get(d) ?? 0 })
    return out
  }, [list])
  const peak = series.reduce((a, b) => (b.y > a.y ? b : a), { x: '—', y: 0 })
  const days = series.length
  const topGift = useMemo(() => {
    const m = new Map<string, number>()
    for (const g of data) m.set(g.regalo, (m.get(g.regalo) ?? 0) + g.cantidad)
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]
  }, [data])
  const done = pct(by[4], total)
  const enter = (i: number) =>
    motionOn ? { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i } } : {}
  const cards = [
    { label: 'Solicitudes', value: total, art: 0, go: () => filter('', country) },
    { label: 'En preparación', value: by[1], art: 1, go: () => filter(states[1], country) },
    { label: 'Enviados', value: by[3], art: 2, go: () => filter(states[3], country) },
    { label: 'Entregados', value: by[4], art: 3, go: () => filter(states[4], country) },
  ]

  return (
    <section className="fin" aria-label="Resumen del taller">
      <motion.div className="finTop" {...enter(0)}>
        <Elf pose="peek" className="peekSide" />
        <div className="finFilters">
          <label className="pillSelect">
            <select aria-label="País" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">Todos los países</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {show(c)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
          <span className="finScope">
            {num(nations)} {nations === 1 ? 'país' : 'países'} · {num(cities)} {cities === 1 ? 'ciudad' : 'ciudades'}
          </span>
        </div>
        <div className="finHead">
          <div className="finHero">
            <span className="finLabel">Regalos solicitados {country ? 'en ' + show(country) : 'en total'}</span>
            <strong className="bigNum">
              <Count value={units} />
              <sup>regalos</sup>
            </strong>
            <span className="finSub">en {num(total)} solicitudes</span>
          </div>
          <dl className="finStats">
            {[
              ['Pendientes', num(by[0]), () => filter(states[0], country)],
              ['Listo para envío', num(by[2]), () => filter(states[2], country)],
              ['Entregado', done + ' %', () => filter(states[4], country)],
              ['Incidentes abiertos', num(incidents), guardian],
            ].map(([k, v, go]) => (
              <button
                key={k as string}
                onClick={go as () => void}
                className={k === 'Incidentes abiertos' && incidents ? 'warn' : ''}
              >
                <dt>{k as string}</dt>
                <dd>{v as string}</dd>
              </button>
            ))}
          </dl>
        </div>
        <div className="toyCards">
          {cards.map((c, i) => (
            <motion.button key={c.label} className="toyCard" onClick={c.go} {...enter(i + 1)}>
              <span>
                <small>{c.label}</small>
                <strong>
                  <Count value={c.value} />
                </strong>
              </span>
              <IconArt index={c.art} />
            </motion.button>
          ))}
        </div>
      </motion.div>

      <div className="finBottom">
        <motion.article className="finBlock" {...enter(5)}>
          <h2 className="finTitle">Avance de la entrega</h2>
          <strong className="midNum">
              {done}
              <sup>%</sup>
            </strong>
          <div
            className="progress"
            role="progressbar"
            aria-valuenow={done}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Solicitudes entregadas"
          >
            <i style={{ width: done + '%' }} />
          </div>
          <div className="progressLegend">
            <span>Entregadas {num(by[4])}</span>
            <span>Total {num(total)}</span>
          </div>
          <p className="finNote">
            {total
              ? `${num(by[4])} solicitudes ya llegaron a su destino, ${num(by[3])} van en el trineo y ${num(by[2])} esperan en el muelle de carga.`
              : 'No hay solicitudes en este filtro.'}
          </p>
          <CredLink onClick={() => filter(states[3], country)}>Ver lo que va en el trineo</CredLink>
        </motion.article>

        <motion.article className="finBlock" {...enter(6)}>
          <h2 className="finTitle">Cartas recibidas por día</h2>
          <LineChart points={series} label="Solicitudes recibidas por día" />
          <Rows
            rows={[
              { label: 'Día con más cartas', value: peak.y ? num(peak.y) : '—', unit: peak.y ? peak.x : undefined },
              { label: 'Promedio diario', value: days ? (total / days).toFixed(1).replace('.', ',') : '—', unit: days ? 'por día' : undefined },
              {
              label: 'Regalo más pedido',
              value: topGift ? num(topGift[1]) : '—',
              pre: topGift ? show(topGift[0]) : undefined,
              unit: topGift ? 'uds.' : undefined,
            },
            ]}
          />
        </motion.article>

        <motion.article className="finBlock" {...enter(7)}>
          <h2 className="finTitle">Estado de entrega</h2>
          <Rows
            rows={states.map((s, i) => ({
              label: labels[i],
              value: num(by[i]),
              note: pct(by[i], total) + '%',
              dot: dots[i],
              onClick: () => filter(s, country),
            }))}
          />
          <div className={'guardMini' + (pending || incidents ? ' on' : '')}>
            <Elf pose="secret" className="guardElf" />
            <div>
              <span className="finLabel">Guardian</span>
              <b>
                {blocked
                  ? `${num(blocked)} ${blocked === 1 ? 'solicitud bloqueada' : 'solicitudes bloqueadas'}`
                  : 'Ninguna solicitud bloqueada'}
              </b>
              <CredLink onClick={guardian}>Ir a Guardian</CredLink>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  )
}
