import { clamp, ease, project, type View } from './geo'

type Brush = CanvasRenderingContext2D
const tau = Math.PI * 2
export const seconds = 4.64
const cream = '#fff9e9',
  evergreen = '#0b1d15',
  brass = '#edb864'

// Bordes irregulares en coordenadas polares. Una misma onda conserva su silueta al crecer.
function edge(angle: number, seed: number) {
  const a = angle + seed
  return (
    1 +
    0.056 * Math.sin(7 * a) +
    0.047 * Math.cos(13 * a) +
    0.034 * Math.sin(21 * a) +
    0.026 * Math.sin(39 * a) +
    0.015 * Math.cos(71 * a) +
    0.01 * Math.sin(127 * a) +
    0.006 * Math.cos(231 * a)
  )
}
const contours = Array.from({ length: 4 }, (_, i) =>
  Array.from({ length: 840 }, (_, j) => {
    const a = (j * tau) / 840,
      d = edge(a, 2.64 * i)
    return { x: Math.cos(a) * d, y: Math.sin(a) * d }
  }),
)
function splash(c: Brush, r: number, index: number) {
  c.beginPath()
  for (const { x, y } of contours[index]) c.lineTo(x * r, y * r)
  c.closePath()
}
function checks(c: Brush, step: number) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 2 * step
  const g = tile.getContext('2d')!
  g.fillStyle = '#dfb754'
  g.fillRect(0, 0, step * 2, step * 2)
  g.fillStyle = '#153b2b'
  g.fillRect(0, 0, step, step)
  g.fillRect(step, step, step, step)
  return c.createPattern(tile, 'repeat')!
}

// Las columnas del rótulo son más estrechas junto a la esfera que en su borde exterior.
// Preparamos cada glifo una vez para no medir texto ni deformarlo en cada fotograma.
const brand = 'MEGATHLON2026'
let warming = false
export function prepareLettering() {
  if (warming) return
  warming = true
  void document.fonts
    .load('220px Anton')
    .then(() => {
      const letters = [...new Set(brand + '%1234567890')]
      const warm = () => {
        const ch = letters.shift()
        if (!ch) return
        glyph(ch, false)
        if (brand.includes(ch)) glyph(ch, true)
        requestAnimationFrame(warm)
      }
      requestAnimationFrame(warm)
    })
    .catch(() => {
      warming = false
    })
}
const glyphs = new Map<string, HTMLCanvasElement>()
function glyph(ch: string, outline: boolean) {
  const id = ch + outline
  const cached = glyphs.get(id)
  if (cached) return cached
  const src = document.createElement('canvas')
  src.width = 182
  src.height = 348
  const g = src.getContext('2d')!
  g.font = '220px Anton,sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const metrics = g.measureText(ch)
  g.translate(91, 174)
  g.scale(166 / metrics.width, 314 / (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent))
  g.lineWidth = outline ? 1.9 : 3.8
  g.lineJoin = 'round'
  g.strokeStyle = g.fillStyle = cream
  const y = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) * 0.5
  g.strokeText(ch, 0, y)
  if (!outline) g.fillText(ch, 0, y)
  const out = document.createElement('canvas')
  out.width = 182
  out.height = 348
  const b = out.getContext('2d')!
  for (let i = 0; i < 348; i++) {
    const width = 182 * (1 - (0.56 * i) / 348)
    b.drawImage(src, 0, i, 182, 1, 91 - width / 2, i, width, 1)
  }
  glyphs.set(id, out)
  return out
}

function typeRing(c: Brush, r: number, t: number, percent: number) {
  c.save()
  c.scale(r, r)
  c.strokeStyle = cream
  const number = percent + '%'
  for (let i = 0; i < brand.length + number.length; i++) {
    const top = i < brand.length
    const j = top ? i : i - brand.length
    const letter = top ? brand[j] : number[j]
    const delay = top ? 0.36 + i * 0.041 : 0.07 + j * 0.035
    const grow = ease((t - delay) / 0.18)
    if (!grow) continue
    const open = top ? ease((t - delay - 0.12) / 0.22) : 1
    const fill = top ? ease((t - 0.98 - i * 0.033) / 0.2) : 1
    const a = top ? -1.48 + i * 0.239 + (i >= 9 ? 0.085 : 0) : 2.056 + j * 0.363
    c.save()
    c.rotate(a)
    c.translate(0, -1.91)
    const stretch = grow * (1 + 0.1 * Math.sin(open * Math.PI))
    c.scale(stretch, stretch)
    if (open < 1) {
      c.globalAlpha = 1 - open
      c.lineWidth = 0.013
      c.beginPath()
      c.ellipse(0, 0, 0.14 + 0.056 * open, 0.32 + 0.09 * open, 0, 0, tau)
      c.stroke()
    }
    if (open > 0) {
      c.globalAlpha = open
      const width = top ? 0.633 : 0.947
      const height = 0.62 + 0.84 * open
      if (fill < 1) c.drawImage(glyph(letter, true), -width / 2, -height / 2, width, height)
      if (fill > 0) {
        if (fill < 1) {
          c.beginPath()
          c.moveTo(-0.65, 1)
          for (let x = -0.65; x <= 0.65; x += 0.025)
            c.lineTo(x, 0.84 - 1.68 * fill + 0.077 * Math.sin(10 * x + 2 * i + 12 * t))
          c.lineTo(0.65, 1)
          c.closePath()
          c.clip()
        }
        c.drawImage(glyph(letter, false), -width / 2, -height / 2, width, height)
      }
    }
    c.restore()
  }
  c.restore()
}

// La malla se proyecta en 3D. El frente de la onda recorta también la cara posterior.
function globeGrid(c: Brush, r: number, t: number, view: View) {
  c.save()
  c.rotate(0.39 - 0.59 * ease((t - 2.08) / 0.68))
  const surface = new Path2D()
  surface.arc(0, 0, r, 0, tau)
  c.clip(surface)
  const amount = ease((t - 0.24) / 0.5)
  const fill = new Path2D()
  fill.moveTo(-r, -r)
  for (let i = 0; i <= 80; i++) {
    const x = i / 40 - 1
    fill.lineTo(
      x * r,
      r * (-1.15 + amount * 2.3 + 0.065 * Math.sin(6 * x + t * 14) + 0.027 * Math.sin(10 * x - t * 9)),
    )
  }
  fill.lineTo(r, -r)
  fill.closePath()
  const lines = new Path2D()
  function curve(lat: number | null, lon: number | null) {
    let pen = false
    for (let i = 0; i <= 120; i++) {
      const p = project({ lat: lat ?? i * 1.5 - 90, lon: lon ?? i * 3 - 180 }, view)
      if (p.z >= 0 && pen) lines.lineTo(p.x * r, p.y * r)
      else lines.moveTo(p.x * r, p.y * r)
      pen = p.z >= 0
    }
  }
  for (let i = -6; i < 6; i++) curve(null, i * 30)
  for (let i = -3; i <= 3; i++) curve(i * 22.5, null)
  c.lineWidth = Math.max(0.8, r * 0.009)
  c.strokeStyle = brass
  c.stroke(lines)
  c.stroke(surface)
  c.clip(fill)
  const lacquer = c.createRadialGradient(-r * 0.33, -r * 0.38, r * 0.06, 0, 0, r * 1.16)
  lacquer.addColorStop(0, '#ac2833')
  lacquer.addColorStop(0.7, '#891c28')
  lacquer.addColorStop(1, '#641323')
  c.fillStyle = lacquer
  c.fill(surface)
  c.strokeStyle = brass
  c.stroke(lines)
  c.stroke(surface)
  c.restore()
}

// Recorte sobre la propia capa WebGL. Safari puede componer el planeta y
// las rutas sin copiar ambos lienzos a un tercero en cada fotograma.
function reveal(t: number, w: number, h: number, r: number) {
  if (t >= 2.98) return 'none'
  const path = ['0 0', '100% 0']
  const front = -1.34 + 2.76 * ease((t - 2.35) / 0.61)
  for (let i = 72; i >= 0; i--) {
    const x = i / 36 - 1
    const y =
      front + 0.078 * Math.cos(x * 14 + t * 6) + 0.03 * Math.sin(x * 41 + t * 12) + 0.012 * Math.cos(x * 127)
    path.push((w * 0.5 + x * r * 1.38).toFixed(1) + 'px ' + (h * 0.5 + r * y).toFixed(1) + 'px')
  }
  return 'polygon(' + path.join(',') + ')'
}
export function opening(canvas: HTMLCanvasElement, surface: HTMLDivElement) {
  const c = canvas.getContext('2d')!
  let pattern: CanvasPattern
  surface.style.visibility = 'hidden'
  canvas.parentElement!.append(surface)
  return function paint(t: number, box: HTMLElement, r: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const scale = Math.min(devicePixelRatio, 1.65, 2050 / Math.max(w, h))
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale) || !pattern) {
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      pattern = checks(c, Math.max(7, Math.round(Math.min(w, h) / 52)))
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, w, h)
    const u = Math.min(w * 1.13, h),
      unit = u * 0.147
    const slide = ease((t - 3.57) / 1.025)
    const dawn = ease((t - 3.62) / 0.9)
    const pos = box.getBoundingClientRect()
    const finalR = (pos.width * r) / box.clientWidth
    const size = unit * (0.31 + 0.69 * (1 - (1 - clamp(t / 0.38, 0, 1)) ** 3))
    const zoom = ease((t - 2.22) / 0.62)
    const radius = (size + (u * 0.33 - size) * zoom) * (1 - slide) + finalR * slide
    const x = w / 2 + (pos.left + pos.width / 2 - w / 2) * slide
    const y = h * (0.5 - 0.014 * zoom) * (1 - slide) + (pos.top + pos.height / 2) * slide
    c.save()
    c.globalAlpha = 1 - dawn
    c.fillStyle = t > 3.13 ? cream : evergreen
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    const pct = Math.round(100 * ease((t - 0.43) / 1.12))
    if (canvas.getAttribute('aria-valuenow') !== String(pct))
      canvas.setAttribute('aria-valuenow', String(pct))
    if (t < 2.26) typeRing(c, unit, t, pct)
    const limit = Math.hypot(w, h) * 0.64
    const layers = ['#921e2c', pattern, '#0c3929', cream]
    for (let i = 0; i < layers.length && t <= 3.13; i++) {
      const d = t - 1.746 - i * 0.147
      if (d <= 0) break
      const radius = d * Math.max(u * 1.04, limit / 1.22) + 0.08 * u + ease((t - 2.72) / 0.41) * limit * 0.42
      c.fillStyle = layers[i]
      if (radius >= limit) c.fillRect(-w / 2, -h / 2, w, h)
      else {
        splash(c, radius, i)
        c.fill()
      }
    }
    c.restore()

    c.save()
    c.translate(x, y)
    if (t > 2.25) {
      c.save()
      c.scale(1, 0.1)
      const shadow = c.createRadialGradient(0, radius * 10, 0, 0, radius * 10, radius * 0.72)
      shadow.addColorStop(0, '#2c1b0b4f')
      shadow.addColorStop(1, '#2c1b0b00')
      c.fillStyle = shadow
      c.globalAlpha = zoom * (1 - slide)
      c.fillRect(-radius, radius * 9, 2 * radius, 2 * radius)
      c.restore()
    }
    if (t < 2.98) globeGrid(c, radius, t, { lat: 20, lon: -140 + t * 44, zoom: 1 })
    c.restore()
    if (t <= 2.34 || r <= 0) return
    surface.style.visibility = 'visible'
    const width = box.clientWidth,
      height = box.clientHeight
    surface.style.width = width + 'px'
    surface.style.height = height + 'px'
    const tilt = -0.2 * zoom * (1 - slide)
    surface.style.transform = `translate3d(${x}px,${y}px,0) rotate(${tilt}rad) scale(${radius / r}) translate(-50%,-50%)`
    surface.style.clipPath = reveal(t, width, height, r)
  }
}
