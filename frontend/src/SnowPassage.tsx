import { useLayoutEffect, useRef, useState } from 'react'
import './passage.css'

const tau = Math.PI * 2
const clamp = (v: number) => Math.max(0, Math.min(1, v))
function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

// Un campo periódico con varias escalas de turbulencia. Las capas de polvo
// se desplazan a distintas velocidades sin bordes ni filtros de pantalla.
function makePowder() {
  const tile = surface(512, 256)
  const g = tile.getContext('2d')!
  const pixels = g.createImageData(tile.width, tile.height)
  const density = new Float32Array(tile.width * tile.height)
  for (let octave = 0; octave < 7; octave++) {
    const n = 4 << octave,
      field = Float32Array.from({ length: n * n }, () => Math.random() - 0.5)
    const amplitude = 0.62 ** octave
    for (let y = 0; y < tile.height; y++) {
      const v = (y * n) / tile.height,
        top = Math.floor(v),
        bottom = (top + 1) % n
      const fy = ease(v - top)
      for (let x = 0; x < tile.width; x++) {
        const u = (x * n) / tile.width,
          left = Math.floor(u),
          right = (left + 1) % n
        const fx = ease(u - left)
        const a = field[top * n + left] * (1 - fx) + field[top * n + right] * fx
        const b = field[bottom * n + left] * (1 - fx) + field[bottom * n + right] * fx
        density[y * tile.width + x] += (a * (1 - fy) + b * fy) * amplitude
      }
    }
  }
  for (let j = 0; j < density.length; j++) {
    const d = clamp(0.42 + density[j] * 1.14),
      i = j * 4
    pixels.data[i] = 161 + d * 88
    pixels.data[i + 1] = 195 + d * 58
    pixels.data[i + 2] = 222 + d * 33
    pixels.data[i + 3] = 255 * ease(d)
  }
  g.putImageData(pixels, 0, 0)
  return tile
}

function snowSprite(soft: boolean) {
  const tile = surface(72, 28)
  const g = tile.getContext('2d')!
  g.scale(72 / 28, 1)
  const glow = g.createRadialGradient(14, 14, 0, 14, 14, 14)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(soft ? 0.18 : 0.48, soft ? '#f6fcff99' : '#f6fdfff5')
  glow.addColorStop(1, '#d7f1ff00')
  g.fillStyle = glow
  g.fillRect(0, 0, 28, 28)
  return tile
}

let powder: HTMLCanvasElement | undefined
export function prepareSnow() {
  powder ??= makePowder()
}

function animate(canvas: HTMLCanvasElement, covered?: () => void, done?: () => void) {
  const context = canvas.getContext('2d')
  if (!context) {
    covered?.()
    done?.()
    return
  }
  const g = context
  const travel = !!covered
  // Reservar los píxeles de Retina para el texto y la esfera. La niebla
  // y los copos ya llevan desenfoque de movimiento.
  const dpr = Math.min(1.35, devicePixelRatio, 1536 / Math.max(1, canvas.clientWidth))
  let w = 0,
    h = 0
  function fit() {
    if (w === canvas.clientWidth && h === canvas.clientHeight) return
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  fit()
  const watch = new ResizeObserver(fit)
  watch.observe(canvas)
  if (travel) prepareSnow()
  const flakes = [snowSprite(false), snowSprite(true)]
  const count = travel
    ? Math.max(740, Math.min(1750, Math.round((w * h) / 540)))
    : Math.min(260, Math.round(w * 0.24))
  const snow = Array.from({ length: count }, (_, i) => {
    const z = (i / count) ** 2
    return {
      x: Math.random(),
      y: Math.random(),
      depth: z,
      r: (0.65 + Math.random() * 0.8) * (1.65 + z * z * 8),
      speed: (0.52 + z * 1.9) * (0.84 + 0.32 * Math.random()),
      phase: Math.random() * tau,
    }
  })

  function clouds(time: number, angle: number, sx: number, sy: number, speed: number, opacity: number) {
    if (!powder || opacity < 0.001) return
    const tw = sx * Math.max(w, h * 0.94),
      th = sy * h
    const dx = (time * speed * tw) % tw,
      dy = ((time * 0.085 + sx) * th) % th
    g.save()
    g.globalAlpha = opacity
    g.translate(w / 2, h / 2)
    g.rotate(angle)
    const xmax = (w + h * Math.abs(angle)) * 0.51,
      ymax = (h + w * Math.abs(angle)) * 0.51
    for (let x = dx - tw * Math.ceil((dx + xmax) / tw); x < xmax; x += tw) {
      for (let y = dy - th * Math.ceil((dy + ymax) / th); y < ymax; y += th)
        g.drawImage(powder, x, y, tw + 1, th + 1)
    }
    g.restore()
  }

  function draw(t: number) {
    g.clearRect(0, 0, w, h)
    const gust = ease(t / 0.53) * (1 - ease((t - 1.58) / 0.78))
    const force = ease(t / 0.92) * (1 - ease((t - 1.32) / 0.97))
    const whiteout = ease((t - 0.44) / 0.56) * (1 - ease((t - 1.29) / 0.53))
    const wind = t * 0.9 + 0.049 * Math.sin(5.3 * t)
    if (travel) {
      // La condensación azul enfría la escena antes de perder visibilidad.
      g.globalAlpha = 0.39 * gust
      g.fillStyle = '#5585a6'
      g.fillRect(0, 0, w, h)
      g.globalAlpha = whiteout
      g.fillStyle = '#b2cfe1'
      g.fillRect(0, 0, w, h)
      g.globalAlpha = 1
      clouds(wind, 0.09, 1.46, 1.32, 0.42, 0.91 * gust)
      clouds(wind, 0.215, 1.22, 0.77, 0.77, 0.83 * force)
      clouds(wind, 0.27, 1.65, 0.48, 0.88, 0.52 * gust)
    }
    // Nieve lejana, nieve a media distancia y cristales cercanos fuera de foco.
    // Los cambios de dirección y las estelas siguen la velocidad del viento.
    const scale = travel ? 1 : 0.64
    const intensity = travel ? ease(t / 0.26) * (1 - ease((t - 1.66) / 0.7)) : 0.53 * gust
    const distance = Math.max(w, h * 0.87)
    const flow = t * 0.44 + 0.64 * (t - (Math.sin((t * tau) / 2.36) * 2.36) / tau)
    const drift = travel ? flow : t * 0.91
    const stretch = travel ? 0.3 + force * 1.1 : 0.5
    const angle = 0.24 + 0.07 * Math.sin(t * 4.4)
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const spanX = w * c + h * s + 210,
      spanY = h * c + w * s + 100
    g.save()
    g.translate(w / 2, h / 2)
    g.rotate(angle)
    for (const f of snow) {
      const { x, y, depth, r, speed, phase } = f
      const wave = phase + t * (2.6 + 3 * depth)
      const px = (((x + (drift * distance * speed) / spanX) % 1) - 0.5) * spanX
      const py = (((y + t * (0.037 + 0.022 * depth)) % 1) - 0.5) * spanY + Math.sin(wave) * 29
      const near = depth > 0.91
      const diameter = r * scale * (near ? 2.65 : travel ? 1.21 : 1)
      const length =
        (diameter + scale * (1.7 + depth * 24) * stretch * speed) * (0.84 + 0.23 * Math.sin(phase))
      g.globalAlpha = intensity * (0.44 + 0.45 * Math.sin(wave * 0.43) ** 2) * (near ? 0.62 : 1)
      if (depth > 0.53) {
        g.save()
        g.translate(px, py)
        g.rotate(0.12 * Math.sin(wave) + 0.048 * Math.cos(py * 0.02 + t * 6))
        g.drawImage(flakes[near ? 1 : 0], -length / 2, -diameter / 2, length, diameter)
        g.restore()
      } else g.drawImage(flakes[0], px, py, length, diameter)
    }
    g.restore()
    if (travel) clouds(wind, 0.19, 1.87, 0.65, 1.08, 0.54 * force)
  }
  let switched = false,
    frame = 0
  const start = performance.now()
  const tick = (now: number) => {
    const t = Math.max(0, (now - start) / 1000)
    if (travel && !switched && t >= 1.09) {
      draw(1.09)
      switched = true
      covered!()
    } else if (t >= (travel ? 2.36 : 0.65)) {
      g.clearRect(0, 0, w, h)
      watch.disconnect()
      done?.()
      return
    } else draw(travel ? t : t * 3.65)
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    watch.disconnect()
  }
}

export function SnowPassage({ covered, done }: { covered: () => void; done: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => animate(canvas.current!, covered, done), [covered, done])
  return <canvas className="snowPassage" aria-hidden ref={canvas} />
}
export function RoomGust() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [finished, finish] = useState(false)
  useLayoutEffect(() => animate(canvas.current!, undefined, () => finish(true)), [])
  return finished ? null : <canvas className="roomGust" aria-hidden ref={canvas} />
}
