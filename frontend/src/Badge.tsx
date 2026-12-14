import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

// El cordón reparte la rotación entre diez tramos y la bisagra absorbe el impulso final.
const count = 10
function Strap({ children }: { children: ReactNode }) {
  let content = children
  for (let i = count - 1; i >= 0; i--) {
    content = (
      <div className="strap-seg" style={{ '--i': i } as CSSProperties}>
        <div className="strap-face" aria-hidden>
          <span>EN LA NUBE ✦ ELFO OFICIAL ✦ EN LA NUBE ✦</span>
        </div>
        {content}
      </div>
    )
  }
  return <div className="strap">{content}</div>
}

export function Badge({
  children,
  back,
  playing,
  toggle,
}: {
  children: ReactNode
  back: boolean
  playing: boolean
  toggle: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onTap = useRef(toggle)
  onTap.current = toggle
  useEffect(() => {
    const badge = ref.current!
    const stage = badge.parentElement!
    const segs = badge.querySelectorAll<HTMLElement>('.strap-seg')
    const hinge = badge.querySelector<HTMLElement>('.badge__hinge')!
    const small = matchMedia('(max-width:760px)').matches
    const limit = small ? 0.38 : 0.6
    const clamp = (n: number, m: number) => Math.max(-m, Math.min(n, m))
    let angle = playing ? (small ? 0.15 : 0.28) : 0,
      speed = 0,
      spring = 0,
      lag = 0
    let down: { x: number; y: number; id: number; target: number; time: number; drag: boolean } | undefined
    const history = Array<number>(count * 2 + 1).fill(angle)
    let last = performance.now(),
      raf = 0
    function tick(now: number) {
      const delta = Math.max(0, Math.min((now - last) * 0.06, 3))
      last = now
      if (down?.drag) {
        const prev = angle
        angle += (down.target - angle) * (1 - 0.88 ** delta)
        speed = (angle - prev) / Math.max(0.5, delta)
      } else {
        speed += (-0.0009 * Math.sin(angle) + 0.00003 * Math.sin(now / 1500)) * delta
        speed *= 0.994 ** delta
        angle += speed * delta
        if (Math.abs(angle) > limit) {
          angle = clamp(angle, limit)
          speed *= -0.4
        }
      }
      spring += (clamp(-speed * 9, 0.35) - lag) * 0.045 * delta
      spring *= 0.9 ** delta
      lag += spring * delta
      history.unshift(angle)
      history.pop()
      for (let i = 1; i < count; i++)
        segs[i].style.transform = 'rotate(' + clamp(history[i * 2] - history[(i - 1) * 2], 0.18) + 'rad)'
      badge.style.transform = 'rotate(' + angle + 'rad)'
      hinge.style.transform = 'rotate(' + lag + 'rad)'
      raf = requestAnimationFrame(tick)
    }
    const ac = new AbortController(),
      signal = ac.signal
    badge.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button,form,input,label,a'))
          return
        down = {
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          target: angle,
          time: performance.now(),
          drag: false,
        }
        badge.setPointerCapture(e.pointerId)
      },
      { signal },
    )
    badge.addEventListener(
      'pointermove',
      (e) => {
        if (!down || down.id !== e.pointerId) return
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.drag = true
        if (!playing || !down.drag) return
        badge.classList.add('is-dragging')
        const r = stage.getBoundingClientRect()
        down.target = clamp(
          -Math.atan2(e.clientX - r.left - r.width / 2, Math.max(40, e.clientY - r.top)),
          limit,
        )
      },
      { signal },
    )
    function release(e: PointerEvent) {
      if (!down || down.id !== e.pointerId) return
      const tap = e.type === 'pointerup' && !down.drag && performance.now() - down.time < 480
      down = undefined
      badge.classList.remove('is-dragging')
      if (tap) onTap.current()
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      badge.addEventListener(type, release, { signal })
    if (playing) {
      document.addEventListener(
        'pointermove',
        (e) => {
          if (!down && e.pointerType === 'mouse') speed += clamp(e.movementX, 40) * 0.00004
        },
        { signal },
      )
      raf = requestAnimationFrame(tick)
    }
    return () => {
      ac.abort()
      cancelAnimationFrame(raf)
      badge.classList.remove('is-dragging')
      badge.style.transform = hinge.style.transform = ''
      segs.forEach((s) => (s.style.transform = ''))
    }
  }, [playing])
  return (
    <div className={'badge' + (back ? ' is-flipped' : '')} data-rest={!playing} ref={ref}>
      <Strap>
        <div className="badge__end">
          <div className="gold-clasp badge__clip" aria-hidden>
            <div className="clasp-ring" />
            <div className="clasp-plate" />
          </div>
          <div className="badge__hinge">
            <div className={'badge__pop' + (back ? ' is-popping' : '')}>
              <div className="badge__flip">{children}</div>
            </div>
          </div>
        </div>
      </Strap>
    </div>
  )
}
