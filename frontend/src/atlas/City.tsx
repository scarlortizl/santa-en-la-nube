import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import {
  ArrowLeft,
  Building2,
  Compass,
  Expand,
  Focus,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCw,
  Shrink,
  Snowflake,
} from 'lucide-react'
import type { Ticket } from '../../../backend/shared/model'
import type { Map as StreetMap } from 'maplibre-gl'
import { useSound, useSantaAudio } from '../Music'
import { IconArt, show } from '../ui'
import type { Stop } from './geo'
import { dropFor, locations } from './routes'
import { makeMap } from './streets'
import './city.css'
const film = () => import('./Christmas')
const Christmas = lazy(film)
type Props = {
  city: Stop
  ticket: Ticket
  running: boolean
  moving: boolean
  autoplay: boolean
  back: () => void
  pick: (t: Ticket) => void
  onStage: boolean
}
type Step = 'approach' | 'arrival' | 'explore'

export default function City({ city, ticket, running, moving, autoplay, back, pick, onStage }: Props) {
  const play = useSound()
  const audio = useSantaAudio()
  useEffect(() => {
    void audio.loadLaugh()
  }, [audio])
  const stop = dropFor(city, ticket)
  const spots = locations(city)
  const [step, set] = useState<Step>('approach')
  const [expanded, expand] = useState(false)
  const [error, fail] = useState(false)
  const [limited, limit] = useState(false)
  const [flat, flatten] = useState(false)
  const [ready, loaded] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const map = useRef<StreetMap | null>(null)
  const plane = useRef<HTMLDivElement>(null)
  const markers = useRef<HTMLDivElement>(null)
  const anim = useRef(0)
  const selected = useRef(stop)
  selected.current = stop
  const data = ticket.ref.data!
  const visible = running && onStage
  const cinematic = step === 'arrival' && visible && !ticket.problem
  useEffect(() => {
    if (!stop) return
    let m: StreetMap
    try {
      m = makeMap(frame.current!, stop)
    } catch {
      fail(true)
      loaded(true)
      return
    }
    map.current = m
    const size = new ResizeObserver(() => m.resize())
    size.observe(frame.current!)
    const update = () => {
      const prev: { x: number; y: number }[] = []
      for (const item of markers.current?.querySelectorAll('button') ?? []) {
        const point = spots[Number(item.dataset.n)]
        const { x, y } = m.project([point.lon, point.lat])
        const active = point === selected.current
        const hide = !active && (prev.some((p) => Math.hypot(p.x - x, p.y - y) < 38) || m.getZoom() < 12.4)
        item.style.visibility = hide ? 'hidden' : 'inherit'
        item.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
        if (!hide) prev.push({ x, y })
      }
    }
    m.on('render', update)
    m.on('pitchend', () => flatten(m.getPitch() < 10))
    m.on('error', (e) => {
      if ('sourceId' in e && e.sourceId === 'city') limit(true)
    })
    m.on('sourcedata', (e) => {
      if (e.sourceId === 'city' && e.sourceDataType === 'content') loaded(true)
    })
    m.on('load', () => loaded(true))
    const timeout = window.setTimeout(() => loaded(true), 3800)
    function interact() {
      set((s) => (s === 'approach' ? 'explore' : s))
    }
    m.on('dragstart', interact)
    m.on('rotatestart', (e) => {
      if (e.originalEvent) interact()
    })
    m.on('wheel', interact)
    return () => {
      clearTimeout(timeout)
      size.disconnect()
      m.remove()
      map.current = null
    }
  }, [city.key])
  useEffect(() => {
    if (!expanded) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [expanded])
  useEffect(() => {
    if (!running) return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (expanded) expand(false)
        else if (step !== 'explore') set('explore')
        else back()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [expanded, running, back, step])
  useEffect(() => {
    if (!running || !ready || step !== 'approach') return
    const m = map.current
    if (!moving || !autoplay || ticket.problem || !m || !visible) {
      m?.jumpTo({ center: [stop.lon, stop.lat], zoom: 17.25, bearing: -23, pitch: 57 })
      set(moving && autoplay && visible && !ticket.problem ? 'arrival' : 'explore')
      return
    }
    play('flight')
    const launch = performance.now()
    const origin = spots.find((p) => p !== stop) ?? stop
    const pin = plane.current!
    const draw = (now: number) => {
      const t = Math.min(1, (now - launch) / 4300)
      const q = t * t * (3 - 2 * t)
      const angle = Math.sin(t * Math.PI)
      const lng = origin.lon * (1 - q) + stop.lon * q + 0.0014 * angle
      const lat = origin.lat * (1 - q) + stop.lat * q + 0.0011 * angle
      m.jumpTo({ center: [lng, lat], zoom: 14.35 + 3.02 * q, bearing: 15 - 46 * q, pitch: 35 + 25 * q })
      pin.style.transform = `translate(-50%,calc(-100% - ${angle * 68}px)) rotate(${angle * 16}deg)`
      if (t < 1) anim.current = requestAnimationFrame(draw)
      else set('arrival')
    }
    anim.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(anim.current)
  }, [running, moving, step, stop, ready, visible, spots, play, autoplay, ticket.problem])
  useEffect(() => {
    if (moving) void film().catch(() => {})
  }, [moving])
  useEffect(() => {
    if (!moving) set((s) => (s === 'arrival' ? 'explore' : s))
  }, [moving])
  const end = () => {
    set('explore')
    map.current?.stop()
  }
  const move = (op: 'in' | 'out' | 'rotate' | 'overview' | 'center' | 'tilt') => {
    const m = map.current
    end()
    if (!m) return
    const duration = moving ? 850 : 0
    if (op === 'overview') {
      flatten(true)
      m.easeTo({
        center: [city.point!.lon, city.point!.lat],
        zoom: Math.min(
          11.25,
          Math.max(
            9.25,
            Math.log2(
              (m.getContainer().clientWidth * 40075 * Math.cos((city.point!.lat * Math.PI) / 180)) /
                (512 * 34),
            ),
          ),
        ),
        bearing: 0,
        pitch: 0,
        duration,
      })
    }
    if (op === 'center') {
      flatten(false)
      m.easeTo({ center: [stop.lon, stop.lat], zoom: 17.4, pitch: 60, bearing: -28, duration })
    }
    if (op === 'tilt') {
      m.easeTo({ pitch: flat ? 60 : 0, zoom: flat ? Math.max(m.getZoom(), 16) : m.getZoom(), duration })
      flatten(!flat)
    }
    if (op === 'rotate') m.rotateTo(m.getBearing() + 60, { duration })
    if (op === 'in' || op === 'out') m.zoomTo(m.getZoom() + (op === 'in' ? 0.8 : -0.8), { duration })
  }
  const ctrl = (label: string, fn: () => void, icon: React.ReactNode) => (
    <button aria-label={label} title={label} onClick={fn}>
      {icon}
    </button>
  )
  if (!stop) return null
  return (
    <div
      className={'cityPortal' + (expanded ? ' wideCity' : '')}
      data-visible={running}
      data-step={step}
      inert={!running}
    >
      <div className="streets" ref={frame} />
      <div className="dropMarkers" ref={markers} aria-label="Paradas de la ciudad">
        {[stop, ...spots.filter((s) => s !== stop)].map((p) => {
          const orders = city.tickets.filter((t) => dropFor(city, t) === p)
          const current = p === stop
          if (!orders.length) return null
          return (
            <button
              key={p.name}
              className={current ? 'chosenStop' : ''}
              data-n={spots.indexOf(p)}
              title={p.name + ' · ' + orders.length + ' pedidos'}
              aria-label={'Ver parada ' + p.name}
              onClick={() => (current ? move('center') : pick(orders.find((t) => !t.problem) ?? orders[0]))}
            >
              <span>{current ? <Snowflake size={18} /> : orders.length}</span>
            </button>
          )
        })}
      </div>
      {step === 'approach' && moving && (
        <div className="overCity" ref={plane} aria-hidden>
          <i />
          <i />
          <i />
          <IconArt index={2} />
        </div>
      )}
      {error && (
        <div className="cityMiss">
          <Snowflake />
          Vista urbana sin aceleración gráfica
        </div>
      )}
      <div className="cityBar">
        <button
          aria-label="Volver a las ciudades"
          onClick={() => {
            expand(false)
            back()
          }}
        >
          <ArrowLeft size={16} />
          {city.label}
        </button>
        {!error && (
          <button onClick={() => move('overview')}>
            <MapIcon size={15} />
            Ciudad completa
          </button>
        )}
        {ctrl(
          expanded ? 'Reducir vista' : 'Ampliar ciudad',
          () => expand(!expanded),
          expanded ? <Shrink size={16} /> : <Expand size={16} />,
        )}
      </div>
      {!error && (
        <div className="cityNav">
          {ctrl('Acercar ciudad', () => move('in'), <Plus />)}
          {ctrl('Alejar ciudad', () => move('out'), <Minus />)}
          {ctrl('Girar ciudad', () => move('rotate'), <RotateCw />)}
          {ctrl(
            flat ? 'Inclinar mapa 3D' : 'Vista desde arriba',
            () => move('tilt'),
            flat ? <Building2 /> : <Compass />,
          )}
          {ctrl('Centrar entrega', () => move('center'), <Focus />)}
        </div>
      )}
      <div className="dropInfo" aria-live="polite">
        <div>
          <small>
            {ticket.problem
              ? 'Despacho bloqueado'
              : step === 'approach'
                ? 'Sobrevolando'
                : 'Entrega simulada'}{' '}
            · {ticket.id}
          </small>
          <strong>{stop.name}</strong>
          <span>
            {data.cantidad} × {show(data.regalo)}
          </span>
        </div>
        {ticket.problem ? (
          <span className="blockedCity">Guardian</span>
        ) : step === 'approach' ? (
          <button onClick={end}>Explorar</button>
        ) : (
          <button onClick={() => set('arrival')}>Ver a Santa</button>
        )}
      </div>
      <div className="cityCredit">
        {limited && <span>Mapa parcial · </span>}
        <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>{' '}
        ·{' '}
        <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">
          © OpenMapTiles
        </a>{' '}
        ·{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>
      </div>
      {cinematic && (
        <Suspense fallback={<div className="skyMessage">Preparando la entrega…</div>}>
          <Christmas
            key={ticket.id}
            city={city.label}
            point={stop}
            ticket={ticket}
            moving={moving}
            done={end}
          />
        </Suspense>
      )}
    </div>
  )
}
