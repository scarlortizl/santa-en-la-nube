// Generador opcional del video de bienvenida. Requiere Playwright y FFmpeg con libx264.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
const browser = await chromium.launch({ channel: process.env.TEST_CHROME ? 'chrome' : undefined })
const page = await browser.newPage()
await page.evaluate(
  async (src) => {
    const bg = new Image()
    bg.src = src
    await bg.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1672
    canvas.height = 940
    const g = canvas.getContext('2d', { alpha: false })
    let seed = 14
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pi = 2 * Math.PI
    const flakes = Array.from({ length: 670 }, () => ({
      x: rand() * 1800,
      y: rand() * 1000,
      z: rand() ** 3,
      o: rand(),
      p: rand() * pi,
    }))
    const stars = Array.from({ length: 120 }, () => ({
      x: rand() * 1400,
      y: rand() * 460,
      f: 1 + Math.floor(rand() * 5),
      p: rand() * pi,
    }))
    const tail = Array.from({ length: 110 }, () => [rand(), rand() - 0.5, rand() * pi])
    const bulbs = [
      [36, 120],
      [83, 69],
      [139, 71],
      [193, 56],
      [218, 25],
      [1490, 64],
      [1547, 62],
      [1587, 47],
      [1631, 50],
      [869, 323],
      [1488, 265],
      [1084, 635],
      [690, 610],
      [1437, 609],
      [1038, 508],
      [1202, 485],
      [1277, 502],
      [1374, 509],
      [1514, 435],
      [827, 480],
      [880, 408],
      [922, 477],
      [810, 577],
      [856, 613],
      [925, 585],
      [980, 690],
      [862, 672],
      [744, 685],
      [919, 701],
      [1322, 578],
      [1480, 610],
      [1291, 824],
    ]
    function glow(x, y, r, c, intensity = 1) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, 'rgba(' + c + ',' + intensity + ')')
      gr.addColorStop(0.4, 'rgba(' + c + ',' + intensity * 0.32 + ')')
      gr.addColorStop(1, 'rgba(' + c + ',0)')
      g.fillStyle = gr
      g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    function spark(x, y, r) {
      g.save()
      g.translate(x, y)
      g.fillStyle = '#fff7cb'
      g.beginPath()
      g.moveTo(-r, 0)
      g.quadraticCurveTo(0, 0, 0, -r * 1.4)
      g.quadraticCurveTo(0, 0, r, 0)
      g.quadraticCurveTo(0, 0, 0, r * 1.4)
      g.quadraticCurveTo(0, 0, -r, 0)
      g.fill()
      g.restore()
    }
    function path(s, stroke = 0) {
      const p = new Path2D(s)
      if (stroke) {
        g.lineWidth = stroke
        g.stroke(p)
      } else g.fill(p)
    }
    function ellipse(x, y, a, b) {
      g.beginPath()
      g.ellipse(x, y, a, b, 0, 0, pi)
      g.fill()
    }
    function deer(x, y, p) {
      g.save()
      g.translate(x, y + Math.cos(p) * 1.4)
      g.rotate(Math.sin(p) * 0.065)
      ellipse(0, 0, 11, 4.8)
      path('M4 0 L9 -12 Q10 -16 15 -13 L20 -11 Q19 -7 14 -9 L11 2ZM-9 0L-15 -6Q-9 -5 -8 -3Z')
      path('M11 -12Q6 -16 5 -21 M8 -16L2 -18 0 -21 M7 -18L9 -22 M11 -12L13 -19', 1.35)
      for (const dir of [-1, 1])
        for (const leg of [-1, 1]) {
          g.save()
          g.translate(dir * 7, 2)
          g.rotate(-dir * 0.8 + leg * 0.45 * Math.cos(p))
          path('M-1.5 0L-1.4 6L-4 11L-1 11L1 6L2 0Z')
          g.restore()
        }
      g.restore()
    }
    function sleigh(t) {
      const x = (t - 0.08) * 2600 - 140,
        y = 319 - x * 0.17 + Math.sin(x / 163) * 13
      if (x < -40 || x > 2080) return
      g.save()
      g.translate(x, y)
      g.rotate(-0.14 + 0.04 * Math.cos(x / 163))
      g.globalAlpha = Math.min(1, Math.max(0, (x - 425) / 270), Math.max(0, (1580 - x) / 230))
      g.globalCompositeOperation = 'screen'
      for (const [s, offset, v] of tail) {
        g.save()
        g.globalAlpha *= Math.abs(Math.cos(v + pi * t * 4)) * (1 - s)
        const h = offset * (15 + s * 44) + s * s * 17
        glow(-145 - s * 222, h, 3, '255,200,66')
        spark(-145 - s * 222, h, 1.6)
        g.restore()
      }
      g.globalCompositeOperation = 'source-over'
      g.fillStyle = '#082527'
      g.strokeStyle = '#082527'
      g.lineCap = 'round'
      g.translate(-128, 0)
      path('M-28 -10Q-17 -8 -10 -4 Q5 2 19 -6L13 6 Q-10 11 -20 6Z')
      path('M-27 9 Q-9 14 18 9Q27 8 23 4 M-15 7L-16 11M10 7L10 10', 2)
      ellipse(-14, -9, 11, 9)
      ellipse(2, -6, 7, 8)
      ellipse(4, -15, 5, 5)
      path('M-2 -15Q-3 -23 -12 -20Q1 -29 8 -18Z M4 -15L11 -14 7 -12 9 -8 3 -9Z')
      ellipse(-12, -20, 1.7, 1.7)
      path('M2 -9L13 -7', 3)
      path('M10 -7 Q27 0 48 -6 Q68 -1 92 -6 Q110 -3 136 -4', 0.95)
      for (let i = 0; i < 3; i++) deer(39 + i * 42, -2 - i, pi * t * 18 + i * 1.7)
      glow(141, -15, 3, '255,39,22')
      g.restore()
    }
    window.frame = (i) => {
      const t = i / 336,
        u = pi * t
      g.drawImage(bg, 0, 0)
      g.globalCompositeOperation = 'screen'
      glow(1117, 137, 186, '255,233,179', 0.14 + 0.08 * Math.sin(2 * u))
      for (const [x, y] of stars.map((s) => [s.x, s.y])) {
        if (y < 255 && x > 265) glow(x, y, 1.4, '244,240,221', 0.55)
      }
      for (const s of stars)
        if (s.x > 360 && s.y < 292) spark(s.x, s.y, Math.max(0, Math.sin(s.p + u * s.f)) ** 15 * (s.f + 2))
      for (let j = 0; j < 2; j++) {
        const v = (t + 0.17 + j * 0.46) % 1
        if (v < 0.075) {
          g.save()
          g.globalAlpha = Math.sin((pi * 0.5 * v) / 0.075)
          g.translate(930 + 200 * j - 2500 * v, 38 + 1590 * v)
          const trail = g.createLinearGradient(0, 0, 95, -60)
          trail.addColorStop(0, '#fff7d3')
          trail.addColorStop(1, '#ffefbc00')
          g.strokeStyle = trail
          path('M0 0L95 -60', 1.5)
          spark(0, 0, 6)
          g.restore()
        }
      }
      for (const [j, [x, y]] of bulbs.entries()) {
        const m = (1 + Math.sin(j * 2.45 + u * ((j % 4) + 3))) / 2
        glow(x, y, j === 9 ? 88 : 35, '255,176,55', 0.16 + 0.56 * m)
        if (m > 0.75) spark(x, y, (m - 0.75) * (j === 9 ? 133 : 39))
      }
      glow(1273, 503, 240, '255,134,18', 0.12 + 0.055 * Math.cos(u * 4))
      g.globalCompositeOperation = 'source-over'
      sleigh(t)
      for (const f of flakes) {
        const x =
          ((f.x + Math.sin(u * 2 + f.p) * (34 + 35 * f.z) + Math.cos(u + f.p) * 38 + 1800) % 1800) - 64
        const y = ((f.y + 1000 * t * (1 + Math.floor(f.z * 3))) % 1000) - 30
        const radius = f.z * 3.2 + 0.8
        g.globalAlpha = (0.48 + f.o * 0.45) * (0.81 + 0.19 * Math.sin(u * 4 + f.p))
        if (f.z > 0.44) glow(x, y, radius * 2, '240,251,255', 0.83)
        else {
          g.fillStyle = '#f9fcff'
          ellipse(x, y, radius * 0.83, radius)
        }
      }
      g.globalAlpha = 1
      return canvas.toDataURL('image/jpeg', 0.974).split(',')[1]
    }
  },
  'data:image/webp;base64,' + readFileSync('frontend/public/noche.webp').toString('base64'),
)
const proc = spawn(
  process.env.FFMPEG || 'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    '24',
    '-vcodec',
    'mjpeg',
    '-i',
    '-',
    '-an',
    '-pix_fmt',
    'yuv420p',
    '-vcodec',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-movflags',
    '+faststart',
    'frontend/public/entrada.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
for (let i = 0; i < 336; i++) {
  const data = await page.evaluate((n) => window.frame(n), i)
  if (!proc.stdin.write(Buffer.from(data, 'base64'))) await once(proc.stdin, 'drain')
}
proc.stdin.end()
const [code] = await once(proc, 'exit')
await browser.close()
if (code !== 0) throw Error('Falló la codificación')
