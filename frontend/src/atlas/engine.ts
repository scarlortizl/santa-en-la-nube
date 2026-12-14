import { createSphere } from './sphere'
import { world, ease, clamp, shortest, rad, route, type Stop, type View } from './geo'
import { drawSky, boundary, pinAt, type Pin } from './sky'

export type Scene = {
  id: string
  target: View
  stops: Stop[]
  local: boolean
  focus?: number
  intro: boolean
  fly: boolean
  motion: boolean
  hover: string
  select: (s: Stop) => void
  phase: (p: Phase) => void
}
export type Phase = 'intro' | 'flying' | 'ready' | 'loading' | 'error'
export type Control = 'in' | 'out' | 'center' | 'skip' | 'left' | 'right' | 'up' | 'down'
type Pointer = { x: number; y: number }

function interpolate(a: View, b: View, t: number): View {
  return {
    lon: a.lon + shortest(b.lon - a.lon) * t,
    lat: a.lat + (b.lat - a.lat) * t,
    zoom: a.zoom * (b.zoom / a.zoom) ** t,
  }
}
const pole: View = { lat: 87, lon: 108, zoom: 1.56 }
type Shot = 'intro' | 'flight' | 'move'
function camera(shot: Shot, target: View, start: View, t: number) {
  if (t >= 1) return target
  if (shot === 'intro') return interpolate(pole, target, ease((t - 0.06) / 0.88))
  if (shot !== 'flight') return interpolate(start, target, ease(t))
  const launch = { lon: target.lon - 22, lat: 85, zoom: 1.17 }
  if (t < 0.19) return interpolate(start, launch, ease(t / 0.19))
  const u = ease((t - 0.19) / 0.65)
  const p = route(target, u, 16)
  const tracking = {
    lat: p.lat - 5 - 9 * Math.sin(u * Math.PI),
    lon: p.lon - 22 + 17 * u,
    zoom: 1.17 + 0.53 * u,
  }
  return interpolate(tracking, target, ease((t - 0.63) / 0.21))
}

export async function start(viewport: HTMLDivElement, initial: Scene) {
  const [canvas, backup, overlay] = viewport.querySelectorAll('canvas')
  const sphere = await createSphere(canvas, backup)
  const ctx = overlay.getContext('2d')!
  const hardware = !canvas.hidden
  let scene = initial,
    view = world,
    origin = world,
    pins: Pin[] = []
  let w = 0,
    h = 0,
    r = 0,
    scale = 1
  let lastFrame = 0,
    raf = 0,
    clock = 0,
    started = 0,
    duration = 0,
    dirty = true,
    hover = ''
  const pointers = new Map<number, Pointer>()
  let outline: Path2D | undefined
  let shot: Shot = 'move'
  let drag = false,
    anchor = { x: 0, y: 0 }
  function invalidate() {
    dirty = true
    if (!raf) raf = requestAnimationFrame(render)
  }
  function resize() {
    w = viewport.clientWidth
    h = viewport.clientHeight
    scale = Math.min(2, devicePixelRatio)
    overlay.width = Math.round(w * scale)
    overlay.height = Math.round(h * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    invalidate()
  }
  function update(next: Scene, first = false) {
    const changed = first || scene.id !== next.id
    scene = next
    if (changed) {
      hover = ''
      origin = view
      shot = scene.intro ? 'intro' : scene.fly ? 'flight' : 'move'
      duration = !scene.motion ? 0 : scene.intro ? 3400 : scene.fly ? 4900 : 930
      started = performance.now()
      view = duration ? camera(shot, scene.target, origin, 0) : scene.target
      scene.phase(duration && scene.intro ? 'intro' : duration && scene.fly ? 'flying' : 'ready')
    } else if (!scene.motion && duration) {
      view = scene.target
      duration = 0
      scene.phase('ready')
    }
    invalidate()
  }
  function render(now: number) {
    raf = 0
    const dt = now - lastFrame
    if (scene.motion && dt < 1000 / (hardware ? 65 : 26) && !dirty) {
      raf = requestAnimationFrame(render)
      return
    }
    lastFrame = now
    if (scene.motion) clock += Math.min(75, dt) / 1000
    let t = 1
    if (duration) {
      t = clamp((now - started) / duration, 0, 1)
      view = camera(shot, scene.target, origin, t)
      if (t === 1) {
        duration = 0
        scene.phase('ready')
      }
      dirty = true
    }
    if (w && h) {
      r = Math.min(w * 0.448, h * 0.44) * view.zoom
      const hot = scene.hover || hover
      if (dirty) {
        const id = !scene.local && hot ? scene.stops.find((s) => s.key === hot)?.id : scene.focus
        viewport.classList.toggle('mapZoom', view.zoom > 1.105)
        sphere.draw(view, { w, h, r }, id ?? 0)
        outline = scene.local ? boundary(view, { w, h, r }, scene.stops[0]?.code) : undefined
        dirty = false
      }
      pins = drawSky(
        ctx,
        view,
        { w, h, r },
        {
          stops: scene.stops,
          local: scene.local,
          hovered: hot,
          time: clock,
          boundary: outline,
          flight: shot === 'flight' && duration ? t : null,
          intro: shot === 'intro' ? t : 1,
        },
      )
    }
    if (scene.motion) raf = requestAnimationFrame(render)
  }
  function manual(dx: number, dy: number, factor = 1) {
    if (duration) {
      duration = 0
      scene.phase('ready')
    }
    view = {
      lat: clamp(view.lat + dy, -89, 89),
      lon: shortest(view.lon + dx),
      zoom: clamp(view.zoom * factor, 0.68, 15),
    }
    invalidate()
  }
  function command(action: Control) {
    if (action === 'skip' || action === 'center') {
      origin = view
      duration = action === 'skip' || !scene.motion ? 0 : 720
      shot = 'move'
      if (!duration) view = scene.target
      scene.phase('ready')
      started = performance.now()
      invalidate()
    } else {
      const amount = 14 / view.zoom
      manual(
        action === 'left' ? -amount : action === 'right' ? amount : 0,
        action === 'up' ? amount : action === 'down' ? -amount : 0,
        action === 'in' ? 1.32 : action === 'out' ? 1 / 1.32 : 1,
      )
    }
  }
  const listeners = new AbortController()
  const { signal } = listeners
  const position = (e: PointerEvent) => {
    const box = viewport.getBoundingClientRect()
    return { x: ((e.clientX - box.left) * w) / box.width, y: ((e.clientY - box.top) * h) / box.height }
  }
  function find(point: Pointer) {
    const pin = pinAt(pins, point)
    if (pin) return pin.stop
    if (scene.local || !r) return
    const id = sphere.pick((point.x - w / 2) / r, (point.y - h / 2) / r, view)
    if (id) return scene.stops.find((s) => s.id === id)
  }
  function distance() {
    const [a, b] = pointers.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  viewport.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      viewport.setPointerCapture(e.pointerId)
      anchor = position(e)
      pointers.set(e.pointerId, anchor)
      drag = pointers.size > 1
      viewport.style.cursor = 'grabbing'
    },
    { signal },
  )
  viewport.addEventListener(
    'pointermove',
    (e) => {
      const old = pointers.get(e.pointerId),
        pos = position(e)
      if (!old) {
        const match = find(pos)
        viewport.style.cursor = match ? 'pointer' : 'grab'
        if ((match?.key ?? '') !== hover) {
          hover = match?.key ?? ''
          invalidate()
        }
        return
      }
      if (!drag && Math.hypot(pos.x - anchor.x, pos.y - anchor.y) < 5) return
      drag = true
      hover = ''
      const before = pointers.size > 1 ? distance() : 0
      pointers.set(e.pointerId, pos)
      if (before) manual(0, 0, distance() / before)
      else if (r) manual((old.x - pos.x) / r / rad, (pos.y - old.y) / r / rad)
    },
    { signal },
  )
  function release(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return
    viewport.style.cursor = 'grab'
    if (!drag && e.type === 'pointerup') {
      const s = find(position(e))
      if (s) scene.select(s)
    }
  }
  viewport.addEventListener('pointerup', release, { signal })
  viewport.addEventListener('pointercancel', release, { signal })
  viewport.addEventListener('lostpointercapture', release, { signal })
  viewport.addEventListener(
    'pointerleave',
    () => {
      hover = ''
      invalidate()
    },
    { signal },
  )
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY) return
      e.preventDefault()
      manual(0, 0, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0025))
    },
    { passive: false, signal },
  )
  viewport.addEventListener(
    'keydown',
    (e) => {
      const keys: Record<string, Control> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        '+': 'in',
        '=': 'in',
        '-': 'out',
        Home: 'center',
        Escape: 'skip',
      }
      if (Object.hasOwn(keys, e.key)) {
        command(keys[e.key])
        e.preventDefault()
      }
    },
    { signal },
  )
  const size = new ResizeObserver(resize)
  size.observe(viewport)
  resize()
  update(initial, true)
  return {
    update,
    command,
    dispose() {
      cancelAnimationFrame(raf)
      listeners.abort()
      size.disconnect()
      sphere.dispose()
    },
  }
}
