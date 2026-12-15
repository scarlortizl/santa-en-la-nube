import { useEffect, useRef, useState } from 'react'
import { Map as MapIcon, RotateCcw } from 'lucide-react'
import type { Ticket } from '../../../backend/shared/model'
import { show } from '../ui'
import { useSantaAudio } from '../Music'
import { diorama } from './diorama'
import { clamp } from './geo'
type Film = { city: string; place: string; ticket: Ticket; moving: boolean; done: () => void }

export default function Christmas({ city, place, ticket, moving, done }: Film) {
  const ref = useRef<HTMLCanvasElement>(null)
  const audio = useSantaAudio()
  const [round, replay] = useState(0)
  const [chapter, caption] = useState(0)
  const [flat, poster] = useState(false)
  const [visited, touch] = useState(false)
  const auto = useRef(done)
  auto.current = done
  const yaw = useRef(0)
  const detail = ticket.ref.data!
  useEffect(() => {
    const el = ref.current!
    let stage: ReturnType<typeof diorama> | undefined
    try {
      stage = diorama(el, city, place)
    } catch {
      poster(true)
    }
    let frame = 0,
      stop: (() => void) | undefined
    let last = -1,
      phase = -1,
      start = 0,
      hold = false
    let clicked: number | undefined
    const draw = (now: number) => {
      if (!start) start = now
      const t = moving ? (now - start) / 1000 : 5.8
      if (now - last < 25 && last >= 0) {
        frame = requestAnimationFrame(draw)
        return
      }
      last = now
      const beat = t < 1.54 ? 0 : t < 3.13 ? 1 : t < 4.64 ? 2 : 3
      if (beat !== phase) {
        phase = beat
        caption(phase)
        if (moving) {
          if (phase === 0) audio.play('open')
          if (phase === 1) stop = audio.laugh()
          if (phase === 2) audio.play('turn', 3)
          if (phase === 3) audio.play('restore')
        }
      }
      stage?.draw(t, yaw.current)
      if (t > 8.75 && !hold) {
        auto.current()
        return
      }
      if (moving) frame = requestAnimationFrame(draw)
    }
    const resize = () => {
      stage?.resize()
      if (!moving) stage?.draw(5.8, yaw.current)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    const listeners = new AbortController()
    const { signal } = listeners
    el.addEventListener(
      'pointerdown',
      (e) => {
        clicked = e.clientX
        el.setPointerCapture(e.pointerId)
        hold = true
        touch(true)
      },
      { signal },
    )
    el.addEventListener(
      'pointermove',
      (e) => {
        if (clicked === undefined) return
        yaw.current = clamp(yaw.current - (e.clientX - clicked) * 0.005, -0.66, 0.64)
        clicked = e.clientX
        if (!moving) stage?.draw(5.8, yaw.current)
      },
      { signal },
    )
    el.addEventListener(
      'lostpointercapture',
      () => {
        clicked = undefined
      },
      { signal },
    )
    resize()
    frame = requestAnimationFrame(draw)
    return () => {
      listeners.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      stop?.()
      stage?.dispose()
    }
  }, [city, place, audio, round, moving])
  return (
    <div className="filmStage" data-city={city} data-chapter={chapter}>
      <canvas
        ref={ref}
        aria-label={`Santa entrega un regalo en ${place}, ${city}. Arrastra para girar la cámara.`}
      />
      {flat && <div className="storyFallback" />}
      <div className="filmBar">
        <button className="filmExit" onClick={done}>
          <MapIcon size={16} />
          Explorar ciudad
        </button>
        {moving && (
          <button
            className="filmExit"
            title="Repetir escena"
            aria-label="Repetir escena"
            onClick={() => {
              yaw.current = 0
              touch(false)
              replay((x) => x + 1)
            }}
          >
            <RotateCcw size={16} />
          </button>
        )}
      </div>
      {chapter === 1 && (
        <div className="santaHo" role="status">
          ¡Jo, jo, jo!
        </div>
      )}
      <div className="filmLabel" aria-live="polite">
        <small>{city} · Entrega simulada</small>
        <strong>{chapter === 3 ? '¡Regalo entregado!' : place}</strong>
        <span>
          {ticket.id} · {detail.cantidad} × {show(detail.regalo)}
        </span>
        {moving && !visited && <i key={round} />}
      </div>
    </div>
  )
}
