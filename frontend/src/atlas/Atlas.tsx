import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronRight,
  ChevronDown,
  Compass,
  Earth,
  Gift,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Send,
  SkipForward,
  Snowflake,
  Sparkles,
} from 'lucide-react'
import type { Ticket } from '../../../backend/shared/model'
import { Count, Flourish, show, num, Status } from '../ui'
import { useSound } from '../Music'
import { destinations, flag, getView, type Stop } from './geo'
import { start, type Phase, type Scene, type Control } from './engine'
import './atlas.css'
import { startTrip, dropFor, locations } from './routes'
const City = lazy(() => import('./City'))
export { preparePlanet } from './sphere'

type Props = {
  targetId: string
  workshop: () => void
  tickets: Ticket[]
  motionOn: boolean
  details: (t: Ticket) => void
  requests: (country: string) => void
}
type Choice = {
  zone: string
  nation?: string
  city?: string
  ticket?: string
  action: 'intro' | 'explore' | 'fly'
  serial: number
}
const initial: Choice = { zone: '', action: 'intro', serial: 0 }

const stars = Array.from({ length: 155 }, (_, i) => ({
  left: ((i * 137.51) % 100) + '%',
  top: ((i * i * 1.27 + i * 3.821) % 100) + '%',
  animationDelay: -(i % 31) * 0.16 + 's',
  transform: 'scale(' + ((i % 7) * 0.14 + 0.38) + ')',
}))
function Sky() {
  return (
    <div className="polarSky" aria-hidden>
      <div className="aurora" />
      {stars.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  )
}
function Intro() {
  return (
    <div className="atlasIntro" aria-hidden>
      <div className="polarRush">
        {Array.from({ length: 125 }, (_, i) => (
          <i
            key={i}
            style={
              {
                '--a': i * 137.51 + 'deg',
                '--delay': -(i % 26) * 0.05 + 's',
                '--speed': 0.74 + (i % 13) * 0.055 + 's',
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="polarTitle">
        <Snowflake size={44} />
        <span>90° N &nbsp; ✦ &nbsp; NAVIDAD 2026</span>
        <strong>Polo Norte</strong>
        <Flourish />
      </div>
    </div>
  )
}

function Planet({
  scene,
  phase,
  children,
  urban,
}: {
  scene: Scene
  phase: Phase
  children: React.ReactNode
  urban: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const engine = useRef<Awaited<ReturnType<typeof start>> | null>(null)
  const current = useRef(scene)
  useEffect(() => {
    current.current = scene
    engine.current?.update(scene)
  }, [scene])
  useEffect(() => {
    let disposed = false
    start(box.current!, current.current)
      .then((e) => {
        if (disposed) {
          e.dispose()
          return
        }
        engine.current = e
        if (current.current !== scene) e.update(current.current)
      })
      .catch(() => {
        if (!disposed) current.current.phase('error')
      })
    return () => {
      disposed = true
      engine.current?.dispose()
      engine.current = null
    }
  }, [])
  const command = (c: Control) => engine.current?.command(c)
  const control = (c: Control, title: string, icon: React.ReactNode) => (
    <button aria-label={title} title={title} onClick={() => command(c)}>
      {icon}
    </button>
  )
  return (
    <>
      <div className="orbitBox">
        <div
          ref={box}
          className="globe"
          hidden={urban}
          tabIndex={urban ? -1 : 0}
          role="group"
          aria-label="Globo 3D interactivo. Usa las flechas para girar y más o menos para el zoom. También puedes elegir un destino en la lista."
        >
          <canvas aria-hidden />
          <canvas aria-hidden />
          <canvas aria-hidden />
        </div>
        {phase === 'loading' && (
          <div className="skyMessage polarCompass" role="status">
            <div aria-hidden>
              <Snowflake size={52} strokeWidth={1.4} />
            </div>
            <span>Rumbo al Polo Norte</span>
          </div>
        )}
        {phase === 'error' && (
          <div className="skyMessage" role="alert">
            No se pudo cargar el globo. Los pedidos siguen disponibles.
          </div>
        )}
        {phase === 'intro' && <Intro />}
        {children}
      </div>
      {(phase === 'intro' || phase === 'flying') && (
        <button className="skipAtlas" onClick={() => command('skip')}>
          <SkipForward size={15} />
          {phase === 'intro' ? 'Omitir intro' : 'Omitir vuelo'}
        </button>
      )}
      {phase !== 'error' && !urban && (
        <div className="globeControls">
          {control('in', 'Acercar', <Plus size={19} />)}
          {control('out', 'Alejar', <Minus size={19} />)}
          {control('center', 'Centrar mapa', <LocateFixed size={18} />)}
        </div>
      )}
    </>
  )
}

export default function Atlas({ tickets, motionOn, details, requests, targetId, workshop }: Props) {
  const play = useSound()
  const all = useMemo(() => destinations(tickets), [tickets])
  const [choice, choose] = useState<Choice>(() => (targetId && startTrip(all, targetId)) || initial)
  const [arrived, arrive] = useState(-1)
  const [onStage, watch] = useState(true)
  const [phase, setPhase] = useState<Phase>('loading')
  const [hover, focus] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => watch(e.isIntersecting), { threshold: 0.05 })
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])
  const zones = [...new Set(all.map((n) => n.zone))].sort()
  const zone = zones.includes(choice.zone) ? choice.zone : ''
  const filtered = zone ? all.filter((n) => n.zone === zone) : all
  const country = filtered.find((n) => n.key === choice.nation)
  const city = country?.cities.find((s) => s.key === choice.city)
  const ticket = city?.tickets.find((t) => t.id === choice.ticket) ?? city?.tickets[0]
  const canVisit = !!(city?.point && ticket && dropFor(city, ticket))
  const urban = canVisit && arrived === choice.serial && phase === 'ready'
  const stops = country?.cities ?? filtered
  const here = city ?? country
  const orders = here?.tickets ?? filtered.flatMap((c) => c.tickets)
  const gifts = orders.reduce((a, t) => a + t.ref.data!.cantidad, 0)
  const fly = !!city?.point && choice.action === 'fly'
  const active = choice.action === 'intro' && motionOn
  const depth = [zone, country?.key, city?.key].join('/')
  const change = (next: Partial<Choice>, look = false) => {
    focus('')
    choose({ zone, action: 'explore', ...next, serial: choice.serial + 1 })
    if (next.action !== 'intro' && next.action !== 'fly') play('turn', country ? 2 : 1)
    if (look && stage.current && stage.current.getBoundingClientRect().top < -12) {
      window.scrollTo({ top: 0, behavior: motionOn ? 'smooth' : 'instant' })
    }
  }
  const select = (s: Stop) => {
    if (country) change({ nation: country.key, city: s.key, action: s.point ? 'fly' : 'explore' }, true)
    else change({ nation: s.key }, true)
  }
  const scene: Scene = {
    id: depth + '/' + choice.serial,
    target: getView(stops, country, city, zone),
    stops: city?.point ? [city] : city ? [] : stops,
    local: !!country,
    focus: country?.id,
    intro: active,
    fly,
    motion: motionOn && (onStage || (fly && arrived !== choice.serial)) && !urban,
    hover,
    select,
    phase: (p) => {
      setPhase(p)
      if (p === 'ready') arrive(choice.serial)
    },
  }
  useEffect(() => {
    if (phase === 'intro') play('atlas')
  }, [phase, play])
  useEffect(() => {
    if (phase === 'flying' && fly) {
      play('flight')
      const arrive = window.setTimeout(() => play('success'), 4130)
      return () => window.clearTimeout(arrive)
    }
  }, [phase, play, choice.serial, fly])
  const playing = phase === 'intro' || (phase === 'loading' && active)
  const title = city?.label ?? country?.label ?? 'Pedidos por país'
  const back = city ? country!.label : zone || 'Todos los países'
  const follow = (t?: Ticket) =>
    change({ nation: country!.key, city: city!.key, ticket: t?.id, action: 'fly' }, true)
  return (
    <div className={'atlas' + (playing ? ' opening' : '')} data-phase={phase}>
      <Sky />
      <div className="atlasGrid">
        <div className="skyStage" ref={stage}>
          <div className="atlasTitle">
            <div>
              <Snowflake size={15} /> NAVIDAD 2026 <Snowflake size={15} />
            </div>
            <h1>
              Rutas de{' '}
              <i>
                Santa
                <Flourish />
              </i>
            </h1>
          </div>
          <Planet scene={scene} phase={phase} urban={urban}>
            {canVisit && city && ticket && (
              <Suspense
                fallback={
                  urban ? (
                    <div className="skyMessage">
                      <span className="loader" />
                      Entrando en {city.label}…
                    </div>
                  ) : null
                }
              >
                <City
                  key={choice.serial + '-' + ticket.id}
                  city={city}
                  ticket={ticket}
                  running={urban}
                  moving={motionOn}
                  autoplay={fly}
                  onStage={onStage}
                  back={() => change({ nation: country!.key }, true)}
                  pick={(t) => change({ nation: country!.key, city: city.key, ticket: t.id }, true)}
                />
              </Suspense>
            )}
          </Planet>
          <div className="skyCaption" aria-live="polite">
            {city ? (
              <div className="skyJourney" key={choice.serial}>
                {phase === 'flying' ? (
                  <Send size={16} />
                ) : city.point ? (
                  <Check size={16} />
                ) : (
                  <MapPin size={16} />
                )}
                <b>{ticket?.id ?? (city.point ? 'Polo Norte' : 'Sin coordenadas')}</b> · {city.label}
                {phase === 'flying' && <i />}
              </div>
            ) : (
              <span>
                <Compass size={16} /> Arrastra para girar · {country ? 'Elige una ciudad' : 'Elige un país'}
              </span>
            )}
            <button className="openWorkshop" onClick={workshop}>
              <ArrowDown size={15} />
              Ir al taller
            </button>
            {motionOn && phase === 'ready' && !city && (
              <button className="replayAtlas" onClick={() => change({ ...initial }, true)}>
                <RotateCcw size={14} />
                Repetir intro
              </button>
            )}
          </div>
        </div>
        <section className="destinations" aria-label="Explorar pedidos" inert={playing}>
          <div className="mapSheet" key={depth}>
            <div className="sheetTop">
              {country ? (
                <button
                  className="atlasBack"
                  onClick={() => change(city ? { nation: country.key } : {}, true)}
                >
                  <ArrowLeft size={15} />
                  {back}
                </button>
              ) : (
                <div className="sheetTag">
                  <Earth size={16} />
                  {filtered.length} {filtered.length === 1 ? 'país' : 'países'} ·{' '}
                  {filtered.reduce((n, c) => n + c.cities.length, 0)} ciudades
                </div>
              )}
              <h2>
                {country && <span aria-hidden>{flag(country.code)}</span>}
                {title}
              </h2>
              <div className="mapTotals">
                <span>
                  <b>
                    <Count value={orders.length} />
                  </b>
                  {orders.length === 1 ? 'pedido' : 'pedidos'}
                </span>
                <i>✦</i>
                <span>
                  <b>
                    <Count value={gifts} />
                  </b>
                  {gifts === 1 ? 'regalo' : 'regalos'}
                </span>
              </div>
              {!country ? (
                <label className="zoneSelect">
                  <Compass size={18} />
                  <select
                    aria-label="Zona"
                    value={zone}
                    onChange={(e) => change({ zone: e.target.value }, true)}
                  >
                    <option value="">Todas las zonas</option>
                    {zones.map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </label>
              ) : city ? (
                city.point ? (
                  <div className="citySelect">
                    <label className="zoneSelect">
                      <MapPin size={16} />
                      <select
                        aria-label="Parada simulada"
                        value={ticket && dropFor(city, ticket)?.name}
                        onChange={(e) => {
                          const match = city.tickets.find((t) => dropFor(city, t)?.name === e.target.value)
                          if (match) change({ nation: country.key, city: city.key, ticket: match.id }, true)
                        }}
                      >
                        {locations(city).map((s) => {
                          const count = city.tickets.filter((t) => dropFor(city, t) === s).length
                          return count ? (
                            <option value={s.name} key={s.name}>
                              {s.name} · {count}
                            </option>
                          ) : null
                        })}
                      </select>
                      <ChevronDown size={16} />
                    </label>
                    <button
                      className="flyAgain"
                      disabled={phase === 'flying' || !motionOn}
                      title="Repetir vuelo"
                      aria-label="Repetir vuelo"
                      onClick={() => follow(ticket)}
                    >
                      <RotateCcw size={17} />
                    </button>
                  </div>
                ) : (
                  <p>Ciudad sin coordenadas en el mapa.</p>
                )
              ) : (
                <button className="flyAgain" onClick={() => requests(country.tickets[0].ref.data!.pais)}>
                  Ver solicitudes <ArrowUpRight size={17} />
                </button>
              )}
            </div>
            <div className="mapLegend">
              <span>{city ? 'Pedido' : country ? 'Ciudad' : 'Destino'}</span>
              <span>{city ? 'Vuelo' : 'Pedidos'}</span>
            </div>
            <div
              className="mapList"
              key={city ? choice.ticket : undefined}
              ref={(el) => {
                if (el && ticket) {
                  const active = el.querySelector<HTMLElement>('.selected')
                  if (active && el.dataset.focused !== ticket.id) {
                    el.dataset.focused = ticket.id
                    el.scrollTop += active.getBoundingClientRect().top - el.getBoundingClientRect().top
                  }
                }
              }}
              onMouseLeave={() => focus('')}
            >
              {city
                ? city.tickets.map((t) => (
                    <div key={t.id} className={'mapOrder' + (ticket === t ? ' selected' : '')}>
                      <button className="openOrder" onClick={() => details(t)} title={'Abrir ' + t.id}>
                        <small>
                          {t.id} · {t.ref.data!.cantidad} ×
                        </small>
                        <b>{show(t.ref.data!.regalo)}</b>
                        {city.point && <small className="orderPoint">{dropFor(city, t)?.name}</small>}
                        <Status value={t.ref.data!.estado_entrega} blocked={t.problem} />
                      </button>
                      <button
                        className="orderFlight"
                        title={'Seguir ' + t.id}
                        aria-label={'Seguir ' + t.id}
                        disabled={!city.point || !motionOn || (phase === 'flying' && ticket === t)}
                        onClick={() => follow(t)}
                      >
                        <Send size={17} />
                      </button>
                    </div>
                  ))
                : stops.map((s) => (
                    <button
                      className={'destination' + (hover === s.key ? ' pointed' : '')}
                      key={s.key}
                      onClick={() => select(s)}
                      onFocus={() => focus(s.key)}
                      onBlur={() => focus('')}
                      onMouseEnter={() => focus(s.key)}
                      aria-label={s.label + ', ' + s.tickets.length + ' pedidos'}
                    >
                      <span className="mapFlag" aria-hidden>
                        {country ? <MapPin size={18} /> : flag(s.code)}
                      </span>
                      <span className="mapName">
                        {s.label}
                        {!s.point && <small>Sin coordenadas</small>}
                        <i style={{ width: (s.tickets.length / stops[0].tickets.length) * 100 + '%' }} />
                      </span>
                      <b>{num(s.tickets.length)}</b>
                      {country && s.point ? <Send size={15} /> : <ChevronRight size={17} />}
                    </button>
                  ))}
              {!orders.length && <p>No hay pedidos en esta zona.</p>}
            </div>
            <div className="atlasNote">
              {city ? <Gift size={15} /> : <Sparkles size={15} />}{' '}
              {city
                ? 'Paradas simuladas. El estado del pedido se conserva.'
                : country
                  ? 'Elige una ciudad para seguir el vuelo.'
                  : 'Vuelos simulados con los pedidos del taller.'}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
