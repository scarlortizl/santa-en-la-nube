import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, ArrowRight, Clock3, Gift, PackageOpen, ShieldCheck, Truck } from 'lucide-react'
import { states, type Ticket } from '../../backend/shared/model'
import { Count, labels, num, show } from './ui'
import { Elf } from './Elf'

/* Panel de resumen: tarjetas claras sobre el pueblo nocturno, con datos reales del tablero. */
const colors = ['#a8740f', '#c8202f', '#2f6fb0', '#1f7a55', '#6b4fa0']
const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function Donut({ values }: { values: number[] }) {
  const total = values.reduce((a, b) => a + b, 0) || 1
  const r = 52,
    c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg viewBox="0 0 140 140" className="donut" role="img" aria-label="Solicitudes por estado de entrega">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#efe6d6" strokeWidth="20" />
      {values.map((v, i) => {
        const len = (v / total) * c
        const el = (
          <circle
            key={i}
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={colors[i]}
            strokeWidth="20"
            strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 70 70)"
          />
        )
        offset += len
        return el
      })}
    </svg>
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
  const [tab, setTab] = useState<'pais' | 'mes'>('pais')
  const byState = states.map((s) => tickets.filter((t) => t.ref.data!.estado_entrega === s).length)
  const total = tickets.length
  const bars = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of tickets) {
      const g = t.ref.data!
      const k = tab === 'pais' ? g.pais : g.fecha_solicitud.slice(0, 7)
      map.set(k, (map.get(k) ?? 0) + 1)
    }
    const list = [...map.entries()]
    if (tab === 'pais') list.sort((a, b) => b[1] - a[1])
    else list.sort((a, b) => a[0].localeCompare(b[0]))
    return list.slice(0, tab === 'pais' ? 8 : 12)
  }, [tickets, tab])
  const peak = Math.max(1, ...bars.map((b) => b[1]))
  const kpis = [
    { label: 'Solicitudes', value: total, note: 'en el taller', Icon: Gift, state: '' },
    { label: 'Pendientes', value: byState[0], note: 'por preparar', Icon: Clock3, state: states[0] },
    { label: 'En preparación', value: byState[1], note: 'en manos de los elfos', Icon: PackageOpen, state: states[1] },
    { label: 'Enviados', value: byState[3], note: 'en el trineo', Icon: Truck, state: states[3] },
  ]
  const enter = (i: number) =>
    motionOn
      ? { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i } }
      : {}

  return (
    <section className="elfDash" aria-label="Resumen del taller">
      <div className="kpis">
        {kpis.map(({ label, value, note, Icon, state }, i) => (
          <motion.button key={label} className="card kpi" onClick={() => filter(state)} {...enter(i)}>
            {i === 0 && <Elf pose="peek" className="peekTop" />}
            <span className="kpiIcon">
              <Icon size={18} />
            </span>
            <span className="kpiLabel">{label}</span>
            <strong>
              <Count value={value} />
            </strong>
            <small>
              {total ? Math.round((value / total) * 100) + '% · ' : ''}
              {note}
            </small>
          </motion.button>
        ))}
        <motion.button
          className={'card kpi alert' + (pending ? ' on' : '')}
          onClick={guardian}
          {...enter(4)}
        >
          <span className="kpiIcon">{pending ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}</span>
          <span className="kpiLabel">Incidentes abiertos</span>
          <strong>
            <Count value={pending} />
          </strong>
          <small>{pending ? 'bloqueados por Guardian' : 'todo en orden'}</small>
        </motion.button>
      </div>

      <div className="dashGrid">
        <motion.article className="card states" {...enter(5)}>
          <header>
            <h2>Estado de entrega</h2>
          </header>
          <div className="donutWrap">
            <Donut values={byState} />
            <div className="donutCenter">
              <small>Total</small>
              <b>{num(total)}</b>
            </div>
          </div>
          <ul className="legend">
            {states.map((s, i) => (
              <li key={s}>
                <button onClick={() => filter(s)}>
                  <i style={{ background: colors[i] }} />
                  {labels[i]}
                  <b>{num(byState[i])}</b>
                </button>
              </li>
            ))}
          </ul>
        </motion.article>

        <motion.article className="card chart" {...enter(6)}>
          <Elf pose="peek" tone="green" hair="#c58a3c" className="peekTop right" />
          <header>
            <h2>Solicitudes {tab === 'pais' ? 'por país' : 'por mes'}</h2>
            <div className="pills" role="tablist" aria-label="Agrupar por">
              <button role="tab" aria-selected={tab === 'pais'} onClick={() => setTab('pais')}>
                País
              </button>
              <button role="tab" aria-selected={tab === 'mes'} onClick={() => setTab('mes')}>
                Mes
              </button>
            </div>
          </header>
          <div className="bars" role="list">
            {bars.map(([k, n]) => {
              const name =
                tab === 'pais' ? show(k) : months[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(2, 4)
              return (
                <button
                  role="listitem"
                  key={k}
                  className="barCol"
                  title={`${name}: ${num(n)}`}
                  onClick={() => tab === 'pais' && filter('', k)}
                  disabled={tab !== 'pais'}
                >
                  <b>{num(n)}</b>
                  <span className="barTrack">
                    <motion.i
                      initial={motionOn ? { height: 0 } : false}
                      animate={{ height: (n / peak) * 100 + '%' }}
                      transition={{ duration: 0.6 }}
                    />
                  </span>
                  <small>{name}</small>
                </button>
              )
            })}
          </div>
        </motion.article>

        <motion.article className={'card watch' + (pending ? ' on' : '')} {...enter(7)}>
          <Elf pose="guard" tone={pending ? 'red' : 'green'} className="watchElf" />
          <div>
            <span className="eyebrow">Guardian</span>
            <h2>{pending ? 'El Grinch anduvo por aquí' : 'El taller está a salvo'}</h2>
            <p>
              {pending
                ? `${num(pending)} ${pending === 1 ? 'solicitud no coincide' : 'solicitudes no coinciden'} con la copia autorizada.`
                : 'Todas las solicitudes coinciden con la copia autorizada.'}
            </p>
            <button className="btn red" onClick={guardian}>
              Ir a Guardian <ArrowRight size={16} />
            </button>
          </div>
        </motion.article>
      </div>
    </section>
  )
}
