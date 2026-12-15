import { useEffect, useRef, useState, type ReactNode } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'
import {
  X,
  Snowflake,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Clock3,
  PackageCheck,
  PackageOpen,
} from 'lucide-react'
import { useSound } from './Music'
import { Elf } from './Elf'
import { num } from './format'
export { num, norm, show } from './format'
import { states, type Gift } from '../../backend/shared/model'
export const labels = ['Pendiente', 'En preparación', 'Listo para envío', 'Enviado', 'Entregado']
export const flags: Record<string, string> = {
  Argentina: '🇦🇷',
  Bolivia: '🇧🇴',
  Brasil: '🇧🇷',
  Chile: '🇨🇱',
  Colombia: '🇨🇴',
  Ecuador: '🇪🇨',
  Espana: '🇪🇸',
  España: '🇪🇸',
  Francia: '🇫🇷',
  Mexico: '🇲🇽',
  México: '🇲🇽',
  Peru: '🇵🇪',
  Perú: '🇵🇪',
  Uruguay: '🇺🇾',
  Venezuela: '🇻🇪',
}
export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const old = useRef(0)
  useEffect(() => {
    const last = old.current
    old.current = value
    if (reduced || ref.current?.closest('.still')) {
      if (ref.current) ref.current.textContent = num(value)
      return
    }
    const ctrl = animate(last, value, {
      duration: 0.88,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = num(Math.round(n))
      },
    })
    return () => ctrl.stop()
  }, [value, reduced])
  return <span ref={ref}>{num(value)}</span>
}
export function IconArt({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      className={'toy toy' + index}
      style={{ backgroundPosition: (index * 100) / 3 + '% center' }}
    />
  )
}
export function Faculty() {
  return (
    <img
      className="faculty"
      src="/facultad-ucsg.webp"
      alt="UCSG · Facultad de Ingeniería"
      width="723"
      height="190"
    />
  )
}
export function Flourish() {
  return (
    <svg className="flourish" aria-hidden viewBox="0 0 370 45" fill="none">
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
        d="M18 37C67 15 198 4 299 14C333 18 342 28 315 29C293 31 272 18 307 12C327 9 344 11 362 17"
      />
      <path fill="currentColor" d="M62 28Q184 -4 307 15Q209 5 62 28" />
    </svg>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <span className="brandName">
        Santa <i>en la</i> Nube
      </span>
    </span>
  )
}
export function Santa() {
  return <span className="santa" aria-hidden />
}
export function Room({
  screen,
  title,
  subtitle,
  children,
}: {
  screen: number
  title: string
  subtitle: ReactNode
  children?: ReactNode
}) {
  const eyebrow = ['Navidad 2026', 'Correo de los elfos', 'Torre de vigilancia', 'Atlas de los elfos'][
    screen
  ]
  return (
    <section className="hero" data-room={screen}>
      <div className="stage" aria-hidden>
        <div className="scene">
          <i className="shine" />
          <i className="shine b" />
          <i className="shine c" />
          <i className="shine d" />
          <i className="shine e" />
        </div>
      </div>
      <Elf pose={(['pair', 'hang', 'secret', 'wave'] as const)[screen]} className="heroElf" />
      <div className="intro">
        <div className="season">
          <Snowflake size={17} />
          {eyebrow}
          <Snowflake size={17} />
        </div>
        {screen === 0 ? (
          <h1 className="lockup" aria-label="Santa en la Nube">
            <span className="lockTop">
              Santa<i>en la</i>
            </span>
            <span className="lockBottom">Nube</span>
          </h1>
        ) : (
          <h1 className="fancy" aria-label={title}>
            {title}
          </h1>
        )}
        <p>{subtitle}</p>
        {children && <div className="flex">{children}</div>}
      </div>
    </section>
  )
}
export function Status({ value, blocked = false }: { value: Gift['estado_entrega']; blocked?: boolean }) {
  const i = states.indexOf(value)
  const I = blocked ? AlertTriangle : [Clock3, PackageOpen, PackageCheck, Truck, CheckCircle2][i]
  return (
    <span className={'status s' + (blocked ? 5 : i)}>
      <I size={14} />
      {blocked ? 'Bloqueado' : labels[i]}
    </span>
  )
}
export function Select({ children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="select">
      <select {...rest}>{children}</select>
      <ChevronDown size={15} />
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
  eyebrow,
  guardian = false,
}: {
  guardian?: boolean
  title: string
  eyebrow: string
  close: () => void
  children: ReactNode
}) {
  const play = useSound()
  const ref = useRef<HTMLDialogElement>(null)
  const [formError, err] = useState('')
  useEffect(() => {
    const handler = (e: Event) => err((e as CustomEvent).detail)
    window.addEventListener('form-error', handler)
    return () => window.removeEventListener('form-error', handler)
  }, [])
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    play('open')
    document.body.style.overflow = 'hidden'
    return () => {
      node.close()
      play('close')
      document.body.style.overflow = ''
    }
  }, [play])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className={guardian ? 'cap guard' : 'cap'}>
          <div className="row">
            <span className="micro">{eyebrow}</span>
            <button className="square" aria-label="Cerrar" onClick={close}>
              <X size={19} />
            </button>
          </div>
          <h2>{title}</h2>
        </div>
        {formError && (
          <p role="alert" className="notice">
            {formError}
          </p>
        )}
        {children}
      </div>
    </dialog>
  )
}
export function Snow({ active, shimmer = false }: { active: boolean; shimmer?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!active) return
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    let frame = 0,
      w = 0,
      h = 0,
      prev = 0
    const resize = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio)
      w = el.clientWidth
      h = el.clientHeight
      el.width = w * d
      el.height = h * d
      ctx.scale(d, d)
    })
    resize.observe(el)
    const motes: { x: number; y: number; vx: number; vy: number; age: number }[] = []
    let last = 0
    const drift = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.timeStamp - last < 23 || event.clientY > h * 0.5) return
      last = event.timeStamp
      motes.push({
        x: event.clientX,
        y: event.clientY,
        vx: (Math.random() - 0.5) * 44,
        vy: 8 + Math.random() * 24,
        age: 0,
      })
      if (motes.length > 28) motes.shift()
    }
    if (shimmer) window.addEventListener('pointermove', drift, { passive: true })
    const flakes = Array.from({ length: el.clientWidth < 600 ? 61 : 136 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.75 + 0.35,
      p: Math.random() * 6,
    }))
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (now - prev < 28 || !w || !h) return
      const dt = Math.min(50, now - prev) / 1e3
      prev = now
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y = (f.y + (dt * (9 + f.r * 11)) / h) % 1
        f.x = (f.x + (dt * (4 + 7 * Math.sin(now / 1300 + f.p))) / w + 1) % 1
        ctx.fillStyle = 'rgba(255,255,247,' + (0.56 + Math.sin(now / 700 + f.p) * 0.26) + ')'
        ctx.beginPath()
        ctx.arc(f.x * w, f.y * h, f.r, 0, 7)
        ctx.fill()
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i]
        m.age += dt
        if (m.age >= 0.62) {
          motes.splice(i, 1)
          continue
        }
        m.x += m.vx * dt
        m.y += m.vy * dt
        const r = 3.5 * (1 - m.age / 0.62)
        ctx.fillStyle = '#ffda89'
        ctx.beginPath()
        ctx.ellipse(m.x, m.y, r * 0.28, r, 0, 0, Math.PI * 2)
        ctx.ellipse(m.x, m.y, r, r * 0.28, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('pointermove', drift)
      ctx.clearRect(0, 0, w, h)
    }
  }, [active, shimmer])
  return <canvas ref={canvas} className="snow" aria-hidden />
}
export function Confetti({ active }: { active: boolean }) {
  const [on, set] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => set(false), 2300)
    return () => clearTimeout(t)
  }, [])
  const reduce = useReducedMotion()
  return on && active && !reduce ? (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 75 }, (_, i) => (
        <motion.i
          key={i}
          initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: (i % 2 ? 1 : -1) * (50 + i * 7),
            y: [0, -150 - ((i * 13) % 200), 400],
            rotate: i * 65,
          }}
          transition={{ duration: 1.25 + (i % 7) * 0.12, ease: 'easeOut' }}
          style={{ background: ['#DA3242', '#ffce58', '#1caa81', '#80bdfa'][i % 4] }}
        />
      ))}
    </div>
  ) : null
}
/* Separador ondulado entre secciones (granate y crema). */
export function Wave({ flip = false }: { flip?: boolean }) {
  return (
    <div className={'wave' + (flip ? ' flip' : '')} aria-hidden>
      <svg viewBox="0 0 1440 96" preserveAspectRatio="none">
        <path d="M0 40 C240 4 480 70 720 38 C960 8 1200 62 1440 26 L1440 58 C1200 92 960 44 720 72 C480 98 240 44 0 74 Z" fill="#7b1c25" />
        <path d="M0 57 C240 24 480 86 720 55 C960 26 1200 78 1440 42" fill="none" stroke="#f2d586" strokeWidth="1.6" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M0 30 C260 -2 470 58 720 26 C980 -4 1190 50 1440 14" fill="none" stroke="#fbf6ee" strokeWidth="1.2" opacity=".55" />
      </svg>
    </div>
  )
}