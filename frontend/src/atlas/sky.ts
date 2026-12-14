import outlines from './outlines.json'
import { clamp, ease, project, route, type View, type Stop, type Point } from './geo'

export type Size = { w: number; h: number; r: number }
type XY = { x: number; y: number }
type Ctx = CanvasRenderingContext2D
type Rect = XY & { w: number; h: number }
export type Pin = XY & { stop: Stop; rect?: Rect }
export type Layers = {
  stops: Stop[]
  local: boolean
  hovered: string
  time: number
  boundary?: Path2D
  flight: number | null
  intro: number
}

const tau = Math.PI * 2
function dot(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}
function star(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const d = i % 2 === 0 ? r : r * 0.26
    ctx.lineTo(x + Math.cos((i * tau) / 8) * d, y + Math.sin((i * tau) / 8) * d)
  }
  ctx.fillStyle = color
  ctx.fill()
}
function bloom(ctx: Ctx, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#fffadaec')
  g.addColorStop(0.18, '#ffc342a6')
  g.addColorStop(1, '#ffae1700')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// Dos arcos de una órbita inclinada pasan por detrás del planeta.
// La parte visible se recorta en el limbo para mantener libres las etiquetas.
function orbit(ctx: Ctx, { w, h, r }: Size, time: number, opacity: number) {
  const a = Math.min(w * 0.46, r * 1.48)
  if (a < r * 1.15 || opacity <= 0) return
  const b = r * 0.31
  const cut = Math.acos(Math.sqrt((r * r - b * b) / (a * a - b * b)))
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(-0.36)
  const gleam = ctx.createLinearGradient(-a, 0, a, 0)
  gleam.addColorStop(0, '#ffe694c9')
  gleam.addColorStop(0.18, '#ffd08819')
  gleam.addColorStop(0.82, '#ffdb831c')
  gleam.addColorStop(1, '#ffe894e0')
  for (let i = 0; i < 2; i++) {
    ctx.rotate(Math.PI)
    ctx.globalAlpha = opacity * 0.8
    ctx.lineWidth = 1
    ctx.strokeStyle = gleam
    ctx.beginPath()
    ctx.ellipse(0, 0, a, b, 0, -cut, cut)
    ctx.stroke()
    for (let j = 0; j < 15; j++) {
      const t = ((time * 0.065 + j / 15 + i * 0.41) % 1) * 2 - 1
      const x = (a + 10) * Math.cos(t * cut),
        y = (b + 6) * Math.sin(t * cut)
      ctx.globalAlpha = opacity * (1 - t * t) * 0.8
      if (j % 5 === 0) star(ctx, x, y, 3, '#ffe2a1')
      else dot(ctx, x, y, 1, '#ffdb90')
    }
    const t = ((time * 0.125 + i * 0.53) % 1) * 2 - 1
    const x = a * Math.cos(t * cut),
      y = b * Math.sin(t * cut)
    ctx.globalAlpha = opacity * (1 - t * t)
    bloom(ctx, x, y, 17)
    star(ctx, x, y, 7, '#fff6cc')
  }
  ctx.restore()
}

// Las caras del paquete giran alrededor del lazo al avanzar por el arco.
function parcel(ctx: Ctx, x: number, y: number, r: number, phase: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r / 10, r / 10)
  ctx.rotate(0.19 * Math.sin(phase))
  bloom(ctx, 0, 0, 23)
  const a = phase * 0.47
  const corners = Array.from({ length: 4 }, (_, i) => ({
    x: Math.cos(a + (i * tau) / 4) * 11,
    y: Math.sin(a + (i * tau) / 4) * 4.5,
  }))
  const face = (fill: string, pts: XY[]) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    for (const p of pts) ctx.lineTo(p.x, p.y)
    ctx.closePath()
    ctx.fill()
  }
  const at = (k: number, y: number) => ({ x: corners[k].x, y: corners[k].y + y })
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if (corners[i].x < corners[j].x) continue
    const strip = (c: string, u: number, v: number, lo: number, hi: number) => {
      const p = (t: number, d: number) => ({
        x: corners[i].x * (1 - t) + corners[j].x * t,
        y: corners[i].y * (1 - t) + corners[j].y * t + d,
      })
      face(c, [p(u, lo), p(v, lo), p(v, hi), p(u, hi)])
    }
    const light = corners[i].x + corners[j].x < 2
    strip(light ? '#e02b24' : '#981828', 0, 1, -7, 8)
    strip(light ? '#ff5143' : '#cf2025', -0.045, 1.045, -7, -3)
    strip('#65081470', 0, 1, -3, -2)
    strip(light ? '#ffed84' : '#ffb428', 0.39, 0.61, -7, 8)
  }
  face(
    '#ff6950',
    corners.map((_, i) => at(i, -7)),
  )
  ctx.strokeStyle = '#ffdf62'
  ctx.lineWidth = 1.9
  for (const sign of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(0, -7)
    ctx.bezierCurveTo(sign * 14, -8, sign * 6, -18, 0, -7)
    ctx.stroke()
  }
  dot(ctx, 0, -8, 1.8, '#fffcc1')
  ctx.restore()
}

export function pinAt(pins: Pin[], { x, y }: XY) {
  const d = (p: Pin) => Math.hypot(p.x - x, p.y - y)
  const nearest = pins.filter((p) => d(p) < 16).sort((a, b) => d(a) - d(b))[0]
  return nearest ?? pins.find(({ rect: b }) => b && x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h)
}
function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3
}
function labels(ctx: Ctx, size: Size, pins: Pin[], pole: XY | null, layer: Layers) {
  const { w, h } = size,
    small = w < 500
  const occupied: Rect[] = pins.map((p) => ({ x: p.x - 7, y: p.y - 7, w: 14, h: 14 }))
  const font = small ? 11 : 12.5
  ctx.font = '650 ' + font + 'px DM, sans-serif'
  ctx.textBaseline = 'middle'
  function tag(p: XY, label: string, active: boolean, north = false) {
    const width = ctx.measureText(label).width + 20,
      height = small ? 23 : 26
    const sign = p.x > w / 2 ? 1 : -1
    const options = north
      ? [
          [16, 1],
          [-16 - width, 1],
          [-width / 2, 28],
        ]
      : [0, -26, 26, -50, 50].flatMap((y) => [sign, -sign].map((s) => [s > 0 ? 16 : -16 - width, y]))
    for (const [dx, dy] of options) {
      const x = p.x + dx,
        y = p.y + dy - height / 2
      const box = { x, y, w: width, h: height }
      if (x < 3 || x + width > w - 3 || y < 3 || y + height > h - 3 || occupied.some((b) => overlaps(box, b)))
        continue
      occupied.push(box)
      ctx.strokeStyle = active ? '#ffe3a3' : '#ffe1a794'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(clamp(p.x, x, x + width), y + height / 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.roundRect(x, y, width, height, height / 2)
      ctx.fillStyle = active ? '#ffdf93' : '#06251dee'
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = active ? '#2e2318' : '#fff8e4'
      ctx.fillText(label, x + 10, y + height / 2 + 0.5)
      return box
    }
  }
  if (pole) tag(pole, 'Polo Norte', true, true)
  const priority = (p: Pin) =>
    p.stop.key === layer.hovered
      ? 100
      : (({ EC: 10, BR: 9, MX: 8, ES: 7, AR: 6 } as Record<string, number>)[p.stop.code] ?? 0)
  const sorted = pins.slice().sort((a, b) => priority(b) - priority(a))
  const limit = layer.local ? pins.length : small ? 3 : 5
  let drawn = 0
  for (const p of sorted) {
    if (drawn >= limit) break
    const active = p.stop.key === layer.hovered || layer.stops.length === 1
    p.rect = tag(p, p.stop.label, active)
    if (p.rect) drawn++
  }
}
function burst(ctx: Ctx, p: XY, progress: number) {
  if (progress <= 0 || progress >= 1) return
  ctx.save()
  ctx.globalAlpha *= 1 - ease(progress)
  for (let i = 1; i <= 26; i++) {
    const a = (tau * i) / 26,
      d = (48 + 37 * Math.cos(i * 4.8)) * (1 - (1 - progress) ** 3)
    star(
      ctx,
      p.x + d * Math.cos(a),
      p.y + d * Math.sin(a) + 18 * progress * progress,
      i % 3 ? 3 : 6,
      i % 2 ? '#ffcc5a' : '#fffadb',
    )
  }
  ctx.restore()
}

// El contorno se recalcula solo al mover la cámara, no por cada destello.
export function boundary(v: View, { w, h, r }: Size, code?: string) {
  const rings = outlines[code as keyof typeof outlines]
  if (!rings || v.zoom < 1.4) return
  const path = new Path2D()
  for (const ring of rings) {
    let line = false
    for (let i = 0; i <= ring.length; i += 2) {
      const j = i % ring.length
      const p = project({ lon: ring[j] / 100, lat: ring[j + 1] / 100 }, v)
      const x = w / 2 + p.x * r,
        y = h / 2 + p.y * r
      if (p.z > 0) {
        if (line) path.lineTo(x, y)
        else path.moveTo(x, y)
      }
      line = p.z > 0
    }
  }
  return path
}

export function drawSky(ctx: Ctx, v: View, size: Size, layer: Layers) {
  const { w, h, r } = size
  const { stops, local, hovered, time, flight, intro } = layer
  const screen = (p: Point, height = 1) => {
    const q = project(p, v, height)
    const visible = q.z >= 0 || q.x * q.x + q.y * q.y > 1
    return { x: w / 2 + q.x * r, y: h / 2 + q.y * r, visible }
  }
  ctx.clearRect(0, 0, w, h)
  const pins: Pin[] = []
  const pole = screen({ lat: 90, lon: 0 })
  ctx.save()
  ctx.lineCap = 'round'
  const appear = ease((intro - 0.37) / 0.47)
  if (!local && flight === null) orbit(ctx, size, time, appear * (1 - ease((v.zoom - 1) / 0.18)))
  if (layer.boundary) {
    ctx.globalAlpha = ease((v.zoom - 1.4) * 1.6)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#082d3299'
    ctx.lineWidth = 3
    ctx.stroke(layer.boundary)
    ctx.strokeStyle = '#ffe39ee0'
    ctx.lineWidth = 1.4
    ctx.stroke(layer.boundary)
    ctx.globalAlpha = 1
  }
  const gifts: (() => void)[] = []
  const end = flight === null ? ease((intro - 0.02) / 0.84) : ease((flight - 0.19) / 0.65)
  for (const [i, s] of stops.entries()) {
    const point = s.point
    if (!point) continue
    const selected = hovered === s.key || flight !== null || stops.length === 1
    const pos = screen(point)
    if (pos.visible && pos.x > 0 && pos.x < w && pos.y > 0 && pos.y < h) pins.push({ ...pos, stop: s })
    const from = (t: number) => {
      const p = route(point, t, local ? 16 : 27 * Math.sin(1.48 * s.id!))
      return screen(p, p.height)
    }
    const opacity = (hovered && !selected ? 0.18 : selected ? 1 : local ? 0.46 : 0.77) * ease(intro / 0.22)
    ctx.globalAlpha = opacity
    ctx.beginPath()
    let previous = false
    const steps = Math.ceil(60 + v.zoom * 6)
    for (let j = 0; j <= steps; j++) {
      const p = from((j / steps) * end)
      if (previous && p.visible) ctx.lineTo(p.x, p.y)
      else if (p.visible) ctx.moveTo(p.x, p.y)
      previous = p.visible
    }
    ctx.strokeStyle = '#ff951b55'
    ctx.lineWidth = selected ? 5 : 3
    ctx.stroke()
    ctx.lineWidth = selected ? 1.9 : 1.1
    ctx.strokeStyle = selected ? '#fff3be' : i % 2 ? '#fff2cc' : '#ffc55b'
    ctx.stroke()
    if ((flight !== null && flight > 0.84) || (local && stops.length === 1 && v.zoom > 5 && flight === null))
      continue
    const cruise = (time / (5.2 + (i % 4)) + i * 0.37 + 0.07) % 1
    const t = flight !== null ? end : cruise * end
    const a = from(t)
    if (!a.visible || a.x < -30 || a.y < -30 || a.x > w + 30 || a.y > h + 30) continue
    const big = selected || (!hovered && i % 4 === 0 && intro > 0.38)
    for (let j = 1; j < 13; j++) {
      const f = t - (j * 0.004) / v.zoom ** 0.65
      if (f < 0) break
      const q = from(f)
      if (!q.visible) continue
      ctx.globalAlpha = (1 - j / 13) * opacity
      dot(ctx, q.x, q.y, (1 - j / 15) * (big ? 3 : 1.8), '#fff4a6')
    }
    gifts.push(() => {
      ctx.globalAlpha = (hovered && !selected ? 0.25 : 1) * ease((intro - 0.1) / 0.35)
      if (big) parcel(ctx, a.x, a.y, flight !== null ? 19 : w < 500 ? 7 : 10, time * 2.2 + i)
      else {
        bloom(ctx, a.x, a.y, 10)
        star(ctx, a.x, a.y, 4.5, '#fffeea')
      }
    })
  }
  for (const gift of gifts) gift()
  ctx.globalAlpha = ease((intro - 0.69) / 0.26) * (flight === null ? 1 : ease((flight - 0.81) / 0.08))
  if (ctx.globalAlpha > 0.1) labels(ctx, size, pins, pole.visible ? pole : null, layer)
  for (const p of pins) {
    const active = p.stop.key === hovered || stops.length === 1
    const pulse = (time * 0.64 + p.x / 320) % 1
    ctx.save()
    ctx.globalAlpha *= 1 - pulse
    ctx.beginPath()
    ctx.arc(p.x, p.y, 6 + pulse * (active ? 19 : 10), 0, tau)
    ctx.strokeStyle = '#ffdd7d'
    ctx.lineWidth = 1.3
    ctx.stroke()
    ctx.restore()
    bloom(ctx, p.x, p.y, active ? 22 : 12)
    dot(ctx, p.x, p.y, active ? 7 : 5, '#fffad6')
    dot(ctx, p.x, p.y, active ? 5 : 3.2, active ? '#ee3430' : '#f79122')
    if (flight !== null) burst(ctx, p, (flight - 0.835) / 0.165)
    if (local && stops.length === 1 && v.zoom > 5) {
      parcel(ctx, p.x, p.y - 31 + Math.sin(time * 2.5) * 2, 13, time * 0.9)
    }
  }
  if (pole.visible) {
    ctx.globalAlpha = ease(intro / 0.27)
    bloom(ctx, pole.x, pole.y, 36)
    ctx.save()
    ctx.translate(pole.x, pole.y)
    ctx.rotate(Math.PI / 4)
    star(ctx, 0, 0, 10, '#ffad36')
    ctx.restore()
    star(ctx, pole.x, pole.y, 15 + 2 * Math.cos(time * 3), '#ffdc7d')
    star(ctx, pole.x, pole.y, 9, '#fff')
  }
  ctx.restore()
  return pins
}
