import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { states, type Ticket } from '../../backend/shared/model'
import { Count, labels, num, show } from './ui'
import { Elf } from './Elf'

/* Resumen minimalista (estilo app financiera) con datos reales del tablero. */
export const dots = ['#c9a227', '#7b1c25', '#a8766f', '#6f6a64', '#2a2420']
const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const periods = [
  ['Todo', 0],
  ['30 días', 30],
  ['7 días', 7],
  ['Hoy', 1],
] as const
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const day = (iso: string) => {
  const [, m, d] = iso.split('-')
  return Number(d) + ' ' + months[Number(m) - 1]
}
const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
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

export function Rows({ rows }: { rows: { label: string; value: string; dot?: string; onClick?: () => void }[] }) {
  return (
    <ul className="rows">
      {rows.map((r) => (
        <li key={r.label}>
          <button onClick={r.onClick} disabled={!r.onClick}>
            <span>
              {r.dot && <i style={{ background: r.dot }} />}
              {r.label}
            </span>
            <b>{r.value}</b>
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
  motionOn,
  filter,
  guardian,
}: {
  tickets: Ticket[]
  pending: number
  motionOn: boolean
  filter: (state: string, country?: string) => void
  guardian: () => void
}) {
  const [country, setCountry] = useState('')
  const [period, setPeriod] = useState(0)
  const countries = useMemo(() => [...new Set(tickets.map((t) => t.ref.data!.pais))].sort(), [tickets])
  const now = today()
  const from = period ? addDays(now, 1 - period) : ''
  const list = useMemo(
    () =>
      tickets.filter((t) => {
        const g = t.ref.data!
        return (!country || g.pais === country) && (!from || g.fecha_solicitud >= from)
      }),
    [tickets, country, from],
  )
  const total = list.length
  const by = states.map((s) => list.filter((t) => t.ref.data!.estado_entrega === s).length)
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
  const topCountry = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of list) m.set(t.ref.data!.pais, (m.get(t.ref.data!.pais) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]
  }, [list])
  const gone = by[3] + by[4]
  const enter = (i: number) =>
    motionOn ? { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i } } : {}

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
          <div className="pills" role="tablist" aria-label="Periodo">
            {periods.map(([name, n]) => (
              <button key={name} role="tab" aria-selected={period === n} onClick={() => setPeriod(n)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="finHead">
          <div className="finHero">
            <span className="finLabel">Solicitudes {country ? 'en ' + show(country) : 'en el taller'}</span>
            <strong className="bigNum">
              <Count value={total} />
              <sup>regalos</sup>
            </strong>
          </div>
          <dl className="finStats">
            {[
              ['Pendientes', by[0], () => filter(states[0], country)],
              ['En preparación', by[1], () => filter(states[1], country)],
              ['Enviados', by[3], () => filter(states[3], country)],
              ['Incidentes', blocked, guardian],
            ].map(([k, v, go]) => (
              <button key={k as string} onClick={go as () => void} className={k === 'Incidentes' && v ? 'warn' : ''}>
                <dt>{k as string}</dt>
                <dd>{num(v as number)}</dd>
              </button>
            ))}
          </dl>
        </div>
      </motion.div>

      <div className="finBottom">
        <motion.article className="finBlock" {...enter(1)}>
          <h2 className="finTitle">Entregas completadas</h2>
          <strong className="midNum">{num(by[4])}</strong>
          <div className="progress" role="progressbar" aria-valuenow={pct(by[4], total)} aria-valuemin={0} aria-valuemax={100} aria-label="Entregas completadas">
            <i style={{ width: pct(by[4], total) + '%' }} />
          </div>
          <div className="progressLegend">
            <span>Entregados {num(by[4])}</span>
            <span>Meta {num(total)}</span>
          </div>
          <p className="finNote">
            {total
              ? `${num(gone)} de ${num(total)} regalos ya salieron del taller (${pct(gone, total)} %): ${num(by[3])} van en el trineo y ${num(by[4])} ya llegaron.`
              : 'No hay solicitudes en este filtro.'}
          </p>
          <CredLink onClick={() => filter(states[4], country)}>Ver entregados</CredLink>
        </motion.article>

        <motion.article className="finBlock" {...enter(2)}>
          <h2 className="finTitle">Solicitudes por día</h2>
          <LineChart points={series} label="Solicitudes recibidas por día" />
          <Rows
            rows={[
              { label: 'Solicitudes', value: num(total) },
              { label: 'Día pico', value: peak.y ? `${peak.x} · ${num(peak.y)}` : '—' },
              {
                label: 'País con más pedidos',
                value: topCountry ? `${show(topCountry[0])} · ${num(topCountry[1])}` : '—',
                onClick: topCountry ? () => filter('', topCountry[0]) : undefined,
              },
            ]}
          />
        </motion.article>

        <motion.article className="finBlock" {...enter(3)}>
          <h2 className="finTitle">Estado de entrega</h2>
          <Rows
            rows={states.map((s, i) => ({
              label: labels[i],
              value: `${num(by[i])} · ${pct(by[i], total)} %`,
              dot: dots[i],
              onClick: () => filter(s, country),
            }))}
          />
          <div className={'guardMini' + (pending ? ' on' : '')}>
            <Elf pose="secret" className="guardElf" />
            <div>
              <span className="finLabel">Guardian</span>
              <b>{pending ? `${num(pending)} ${pending === 1 ? 'incidente abierto' : 'incidentes abiertos'}` : 'Todo en orden'}</b>
              <CredLink onClick={guardian}>Ir a Guardian</CredLink>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  )
}
