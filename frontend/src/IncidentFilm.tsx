import { useEffect, useRef, useState } from 'react'
import type { Incident } from '../../backend/shared/model'
import { Backdrop } from './atlas/Backdrop'
import { incidentStop } from './atlas/views'
import { show, norm } from './format'
import { useSound } from './Music'
import { switchModel, type Exchange } from './switchModel'
import './incident-film.css'

function Shot({
  event,
  index,
  count,
  advance,
  done,
}: {
  event: Incident
  index: number
  count: number
  advance: () => void
  done: () => void
}) {
  const gift = event.expected.data
  const actual = event.actual?.data
  const where = gift && incidentStop(gift.ciudad, event.id)
  const effect: Exchange =
    event.kind === 'Eliminación' ? 'missing' : norm(actual?.regalo ?? '') === 'carbon' ? 'coal' : 'other'
  const [changed, swap] = useState(false)
  const el = useRef<HTMLCanvasElement>(null)
  const [flat, fallback] = useState(false)
  const play = useSound()
  const next = useRef(advance)
  next.current = advance
  useEffect(() => {
    let model: ReturnType<typeof switchModel> | undefined
    try {
      model = switchModel(el.current!, effect)
    } catch {
      fallback(true)
    }
    let frame = 0,
      swapped = false
    const start = performance.now()
    const draw = (now: number) => {
      const t = (now - start) / 1000
      model?.draw(t)
      if (!swapped && t >= 2.31) {
        swapped = true
        swap(true)
        play('warning')
      }
      if (t < 5) frame = requestAnimationFrame(draw)
      else next.current()
    }
    play('turn', 2)
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      model?.dispose()
    }
  }, [effect, play])
  const before = gift ? gift.cantidad + ' × ' + show(gift.regalo) : 'Pedido autorizado'
  const after =
    effect === 'missing'
      ? 'Pedido eliminado'
      : actual
        ? actual.cantidad + ' × ' + show(actual.regalo)
        : 'Datos alterados'
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reconstrucción del incidente"
      className="gShow incidentFilm"
      data-effect={effect}
      data-phase={changed ? 'after' : 'before'}
    >
      {where && <Backdrop city={where.city} point={where.point} />}
      <div className="crimeShade" />
      <div className="incidentHeading" role="status">
        <small>
          GUARDIAN &nbsp; ✦ &nbsp; {index + 1} / {count} &nbsp; · &nbsp; {event.id}
        </small>
        <h2>
          {!changed
            ? 'Regalo autorizado'
            : effect === 'missing'
              ? '¡Se llevaron el regalo!'
              : effect === 'coal'
                ? '¡Carbón en la caja!'
                : 'Pedido modificado'}
        </h2>
        <p>{where ? where.point.name + ' · ' + where.city : gift?.ciudad}</p>
      </div>
      <img
        className="incidentActor"
        src={effect === 'missing' ? '/grinch/grinch-jala.webp' : '/grinch/grinch-manos.webp'}
        alt="Grinch"
      />
      <canvas ref={el} aria-hidden="true" />
      {flat && <strong className="exchangeText">{changed ? after : before}</strong>}
      <div className="incidentProof">
        <div>
          <small>Autorizado · v{event.expected.v}</small>
          <b>{before}</b>
        </div>
        <strong aria-hidden>→</strong>
        <div>
          <small>Durante el incidente</small>
          <b>{changed ? after : 'Comparando…'}</b>
        </div>
        <p>
          {event.closed
            ? 'Incidente resuelto · Reproducción del historial'
            : 'Despacho bloqueado · Guardian conserva la versión autorizada'}
        </p>
      </div>
      <button autoFocus className="gSkip" onClick={done}>
        Saltar
      </button>
      <div className="exchangeTime" />
    </div>
  )
}
export function IncidentFilm({ events, done }: { events: Incident[]; done: () => void }) {
  const [index, setIndex] = useState(0)
  const event = events[index]
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') done()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [done])
  return event ? (
    <Shot
      key={event.key}
      event={event}
      index={index}
      count={events.length}
      advance={() => (index + 1 === events.length ? done() : setIndex(index + 1))}
      done={done}
    />
  ) : null
}
