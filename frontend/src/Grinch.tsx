import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, FlaskConical, ShieldCheck, Terminal, TriangleAlert } from 'lucide-react'
import type { Board, Ticket } from '../../backend/shared/model'
import { act, getBoard } from './api'
import { IconArt, show } from './ui'

/* Tabla Operativa del despliegue en AWS (pila "santa"). Se puede cambiar con VITE_TABLA_OPERATIVA. */
export const TABLA_OPERATIVA = import.meta.env.VITE_TABLA_OPERATIVA || 'santa-Operativa-CN5JO72L1F4D'
const MODIFY = 'NAV-0129',
  DELETE = 'NAV-0002'

export const short = (h?: string | null) => (h && h.length > 20 ? h.slice(0, 8) + '…' + h.slice(-8) : (h ?? '—'))
const secs = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',') + ' s'

function pickTargets(tickets: Ticket[]) {
  const free = tickets.filter((t) => !t.problem && t.live)
  const a = free.find((t) => t.id === MODIFY) ?? free[0]
  const b = free.find((t) => t.id === DELETE && t.id !== a?.id) ?? free.find((t) => t.id !== a?.id)
  return [a, b] as const
}

type Kind = 'delete' | 'modify'
type Scene = { kind: Kind; id: string; gift: string }

/* Escena animada: el Grinch se roba los regalos (eliminación) o convierte uno en carbón (modificación). */
export function GrinchShow({ scenes, done }: { scenes: Scene[]; done: () => void }) {
  const [i, step] = useState(0)
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const s = scenes[i]
  useEffect(() => {
    const t = setTimeout(() => (i + 1 < scenes.length ? step(i + 1) : done()), reduced ? 2600 : s?.kind === 'delete' ? 4600 : 4400)
    return () => clearTimeout(t)
  }, [i])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && done()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  if (!s) return null
  const caption =
    s.kind === 'delete'
      ? `El Grinch se robó ${s.id} · ${show(s.gift)}`
      : `El Grinch convirtió ${show(s.gift)} de ${s.id} en carbón`
  return (
    <div className={'gShow ' + s.kind + (reduced ? ' still' : '')} role="alert" key={i}>
      {!reduced && s.kind === 'delete' && (
        <div className="gStage">
          <span className="gDust" aria-hidden />
          <div className="gSackMove">
            <img className="gSack" src="/grinch/saco.webp" alt="" aria-hidden width={520} height={584} />
            {[0, 1, 2].map((n) => (
              <span key={n} className={'gPop p' + n}>
                <IconArt index={0} />
              </span>
            ))}
          </div>
          <div className="gWalk">
            <img className="gGrinch" src="/grinch/grinch-jala.webp" alt="" aria-hidden width={360} height={553} />
          </div>
        </div>
      )}
      {!reduced && s.kind === 'modify' && (
        <div className="gMorph">
          <img className="gRise" src="/grinch/grinch-manos.webp" alt="" aria-hidden width={420} height={746} />
          <span className="gAura" aria-hidden />
          <span className="gGift">
            <IconArt index={0} />
          </span>
          <img className="gCoal" src="/grinch/carbon.webp" alt="" aria-hidden width={318} height={320} />
          <span className="gSpark" aria-hidden />
        </div>
      )}      {reduced && <img className="gStill" src="/grinch/grinch.webp" alt="" aria-hidden />}
      <div className="gTitle">
        <span className="gOh">
          ¡Oh no!
        </span>
        <span className="gSub">{caption}</span>
      </div>
      <button className="gSkip" onClick={done}>
        Saltar
      </button>
    </div>
  )
}

/* Intento bloqueado: la mano del Grinch entra, intenta agarrar el saco, choca con el escudo de Guardian (409) y se retira. */
export function BlockShow({ id, code, done }: { id: string; code: string; done: () => void }) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const t = setTimeout(done, reduced ? 2600 : 5400)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && done()
    addEventListener('keydown', k)
    return () => {
      clearTimeout(t)
      removeEventListener('keydown', k)
    }
  }, [])
  return (
    <div className={'gShow block' + (reduced ? ' still' : '')} role="alert">
      <div className="bStage" aria-hidden>
        <svg className="bArm" viewBox="0 0 560 300">
          <defs>
            <filter id="bFur" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="12" />
            </filter>
            <filter id="bHair" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9" />
              <feDisplacementMap in="SourceGraphic" scale="4" />
            </filter>
            <linearGradient id="bSleeve" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d3242c" />
              <stop offset="0.55" stopColor="#a5161d" />
              <stop offset="1" stopColor="#6e0b10" />
            </linearGradient>
            <radialGradient id="bSkin" cx="0.4" cy="0.35" r="0.8">
              <stop offset="0" stopColor="#c6d94a" />
              <stop offset="0.6" stopColor="#93ab2a" />
              <stop offset="1" stopColor="#5d7316" />
            </radialGradient>
          </defs>
          <path d="M-40 92 C60 70 130 96 190 112 L196 196 C130 214 60 226 -40 220 Z" fill="url(#bSleeve)" />
          <path d="M-40 120 C40 112 110 124 170 140" fill="none" stroke="#ffffff22" strokeWidth="6" strokeLinecap="round" />
          <g filter="url(#bHair)">
            <g className="bF f4">
              <path d="M292 184 C318 188 334 202 338 222 C340 236 336 250 330 260 C326 266 318 262 320 254 C324 240 324 226 318 214 C312 204 302 200 290 198 Z" fill="url(#bSkin)" />
            </g>
            <g className="bF f3">
              <path d="M300 166 C336 166 360 184 368 212 C372 232 370 254 362 270 C358 278 348 274 350 266 C356 248 356 230 350 214 C342 196 326 186 302 182 Z" fill="url(#bSkin)" />
            </g>
            <g className="bF f2">
              <path d="M304 146 C346 140 380 158 392 190 C398 212 396 236 388 254 C384 262 374 258 376 250 C382 232 382 212 374 194 C364 172 338 162 306 162 Z" fill="url(#bSkin)" />
            </g>
            <g className="bF f1">
              <path d="M300 124 C346 112 390 126 410 160 C420 180 420 204 414 222 C410 230 400 228 402 218 C406 200 404 182 394 166 C380 144 346 136 304 142 Z" fill="url(#bSkin)" />
            </g>
            <path d="M206 116 C246 98 298 104 318 134 C336 160 330 192 300 206 C266 220 226 212 208 186 Z" fill="url(#bSkin)" />
            <path d="M236 130 C262 124 290 130 304 146" fill="none" stroke="#5d7316" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            <g className="bF f0">
              <path d="M262 114 C284 88 318 80 344 92 C354 98 348 110 338 106 C316 100 296 108 280 128 Z" fill="url(#bSkin)" />
            </g>
          </g>
          <g filter="url(#bFur)">
            <ellipse cx="200" cy="154" rx="36" ry="64" fill="#f6f1e8" />
            <ellipse cx="208" cy="140" rx="18" ry="40" fill="#ffffff" />
            <ellipse cx="186" cy="176" rx="16" ry="30" fill="#d9d2c4" />
          </g>
        </svg>

        <span className="bRipple" />
        <svg className="bShield" viewBox="0 0 200 240">
          <defs>
            <linearGradient id="bPlum" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7a4a78" />
              <stop offset="0.45" stopColor="#3b1f3e" />
              <stop offset="1" stopColor="#1c0c1f" />
            </linearGradient>
            <linearGradient id="bPlumIn" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a1230" />
              <stop offset="0.6" stopColor="#4b2750" />
              <stop offset="1" stopColor="#24102a" />
            </linearGradient>
          </defs>
          <path d="M100 8 L184 36 C184 120 160 190 100 232 C40 190 16 120 16 36 Z" fill="url(#bPlum)" stroke="#120614" strokeWidth="3" />
          <path d="M100 30 L164 52 C162 120 144 172 100 206 C56 172 38 120 36 52 Z" fill="url(#bPlumIn)" />
          <path d="M100 30 L100 206 C56 172 38 120 36 52 Z" fill="#ffffff10" />
          <path d="M44 58 C60 50 80 44 100 38" fill="none" stroke="#ffffff55" strokeWidth="4" strokeLinecap="round" />
          <path className="bTint" d="M100 8 L184 36 C184 120 160 190 100 232 C40 190 16 120 16 36 Z" fill="#ff4040" />
          <path className="bOk" d="M70 118 L92 140 L134 96" fill="none" stroke="#9be36a" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="bCode">{code.startsWith('409') ? '409' : '✕'}</span>

        <svg className="bSack" viewBox="0 0 320 330">
          <defs>
            <radialGradient id="bVel" cx="0.35" cy="0.35" r="0.85">
              <stop offset="0" stopColor="#d8262f" />
              <stop offset="0.6" stopColor="#9c121a" />
              <stop offset="1" stopColor="#5a070c" />
            </radialGradient>
          </defs>
          <g>
            <rect x="96" y="14" width="96" height="62" rx="4" fill="#a3202c" />
            <rect x="138" y="14" width="10" height="62" fill="#e2bf6a" />
            <rect x="96" y="40" width="96" height="9" fill="#e2bf6a" />
            <rect x="186" y="40" width="70" height="56" rx="4" fill="#b8323f" transform="rotate(8 220 68)" />
            <rect x="215" y="40" width="8" height="56" fill="#e2bf6a" transform="rotate(8 220 68)" />
            <rect x="52" y="54" width="72" height="54" rx="4" fill="#8f1822" transform="rotate(-10 88 80)" />
            <rect x="84" y="54" width="8" height="54" fill="#e2bf6a" transform="rotate(-10 88 80)" />
            <rect x="126" y="70" width="78" height="52" rx="4" fill="#c22a36" />
            <rect x="160" y="70" width="9" height="52" fill="#e2bf6a" />
          </g>
          <path d="M34 128 C20 196 18 270 50 306 C110 334 220 334 278 306 C306 266 300 190 284 128 Z" fill="url(#bVel)" />
          <path d="M70 150 C64 210 72 268 96 300" fill="none" stroke="#ffffff1c" strokeWidth="10" strokeLinecap="round" />
          <g filter="url(#bFur)">
            <ellipse cx="160" cy="124" rx="140" ry="26" fill="#f6f1e8" />
          </g>
          <path d="M100 178 C130 196 190 196 222 178" fill="none" stroke="#e7c1c7" strokeWidth="6" />
          <path d="M160 188 C138 168 120 174 126 190 C132 204 152 196 160 188 C168 196 188 204 194 190 C200 174 182 168 160 188 Z" fill="#f0d4d8" />
          <path d="M156 192 L146 252 M164 192 L176 248" stroke="#f0d4d8" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>
      <div className="gTitle">
        <span className="gOh">¡Bloqueado!</span>
        <span className="gSub">Guardian rechazó el cambio en {id} · la base no cambió</span>
      </div>
      <button className="gSkip" onClick={done}>
        Saltar
      </button>
    </div>
  )
}

function Code({ text }: { text: string }) {
  const [done, set] = useState(false)
  return (
    <div className="cmd">
      <pre>
        <code>{text}</code>
      </pre>
      <button
        className="copy"
        aria-label="Copiar comandos"
        onClick={async () => {
          await navigator.clipboard?.writeText(text)
          set(true)
          setTimeout(() => set(false), 1600)
        }}
      >
        {done ? <Check size={15} /> : <Copy size={15} />} {done ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  )
}

export function GrinchLab({
  board,
  refresh,
  watch,
}: {
  board: Board
  refresh: () => Promise<void>
  watch: (fast: boolean) => void
}) {
  const [mode, setMode] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [blocked, setBlocked] = useState<null | {
    id: string
    code: string
    error: string
    before: string
    after: string
    beforeLive: string
    afterLive: string
  }>(null)
  /* Modo terminal: cronómetro desde "Ya ataqué" hasta que aparece un incidente nuevo. */
  const [since, setSince] = useState<number | null>(null)
  const [found, setFound] = useState<{ ms: number; ids: string[] } | null>(null)
  const [tick, setTick] = useState(0)
  /* Animación del escudo cuando el API rechaza la escritura y el hash no cambió. */
  const [shield, setShield] = useState<null | { id: string; code: string }>(null)
  const base = useRef<Set<string>>(new Set())
  const [defA, defB] = pickTargets(board.tickets)
  const free = board.tickets.filter((t) => !t.problem && t.live)
  /* Por un botón: tipo de ataque (0 ambos, 1 robar, 2 carbón) e IDs elegidos. */
  const [kind, setKind] = useState(0)
  const [modId, setModId] = useState(defA?.id ?? '')
  const [delId, setDelId] = useState(defB?.id ?? '')
  const a = kind !== 1 ? free.find((t) => t.id === modId.trim().toUpperCase()) : undefined
  const b = kind !== 2 ? free.find((t) => t.id === delId.trim().toUpperCase()) : undefined
  /* Cada incidente nuevo (por botón o por la terminal) dispara la animación del Grinch. */
  const seen = useRef<Set<string> | null>(null)
  const [scenes, setScenes] = useState<Scene[]>([])
  useEffect(() => {
    const open = board.incidents.filter((e) => !e.closed)
    if (!seen.current) {
      seen.current = new Set(open.map((e) => e.key))
      return
    }
    const fresh = open.filter((e) => !seen.current!.has(e.key))
    fresh.forEach((e) => seen.current!.add(e.key))
    if (fresh.length)
      setScenes(
        fresh
          .map((e) => ({
            kind: (e.kind === 'Eliminación' ? 'delete' : 'modify') as Kind,
            id: e.id,
            gift: e.expected.data?.regalo ?? 'regalo',
          }))
          .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'delete' ? -1 : 1)),
      )
  }, [board])

  useEffect(() => {
    watch(mode === 0)
    return () => watch(false)
  }, [mode])
  useEffect(() => {
    if (since === null || found) return
    const t = setInterval(() => setTick((n) => n + 1), 250)
    return () => clearInterval(t)
  }, [since, found])
  useEffect(() => {
    if (since === null || found) return
    const fresh = board.incidents.filter((e) => !e.closed && !base.current.has(e.key))
    if (fresh.length) setFound({ ms: Date.now() - since, ids: fresh.map((e) => e.id) })
  }, [board, since, found])

  const commands = [
    `$t = '${TABLA_OPERATIVA}'`,
    `'{"id":{"S":"${MODIFY}"}}' | Set-Content k.json -Encoding ascii`,
    `$body = aws dynamodb get-item --table-name $t --key file://k.json --query Item.body.S --output text`,
    `@{ id = @{ S = '${MODIFY}' }; body = @{ S = ($body -replace 'Bicicleta','Carbon') } } | ConvertTo-Json -Compress | Set-Content g.json -Encoding ascii`,
    `aws dynamodb put-item --table-name $t --item file://g.json`,
    `'{"id":{"S":"${DELETE}"}}' | Set-Content k.json -Encoding ascii`,
    `aws dynamodb delete-item --table-name $t --key file://k.json`,
  ].join('\n')

  async function launch() {
    if (kind !== 1 && !a) return setMsg({ ok: false, text: 'Elige un ID válido y sin incidentes para cambiar a carbón.' })
    if (kind !== 2 && !b) return setMsg({ ok: false, text: 'Elige un ID válido y sin incidentes para robar.' })
    if (a && b && a.id === b.id) return setMsg({ ok: false, text: 'Usa dos solicitudes distintas.' })
    setBusy(true)
    setMsg(null)
    try {
      if (!board.simulation) throw Error('La simulación está desactivada en este despliegue (EnableSimulation=false).')
      await act({
        op: 'simulate',
        targets: [
          ...(a ? [{ id: a.id, v: a.ref.v, kind: 'modify' as const }] : []),
          ...(b ? [{ id: b.id, v: b.ref.v, kind: 'delete' as const }] : []),
        ],
      })
      setMsg({
        ok: true,
        text: `Ataque lanzado sobre ${[a?.id, b?.id].filter(Boolean).join(' y ')}. Guardian ya lo registró abajo.`,
      })
    } catch (e) {
      const m = (e as Error).message
      setMsg({
        ok: false,
        text: /demostrador|grupo|permiso|autoriz/i.test(m)
          ? 'Tu usuario no pertenece al grupo «demostradores»: el API no permite simular ataques. ' + m
          : m,
      })
    } finally {
      await refresh()
      setBusy(false)
    }
  }

  async function attempt() {
    setBusy(true)
    setBlocked(null)
    setMsg(null)
    try {
      const before = await getBoard()
      const t = before.tickets.find((x) => x.id === MODIFY) ?? before.tickets.find((x) => !x.problem)
      if (!t?.ref.data) throw Error('No hay una solicitud disponible para el intento.')
      let code = '200',
        error = ''
      try {
        /* Versión falsa: el Grinch no conoce la versión vigente, así que la escritura condicional se rechaza. */
        await act({ op: 'edit', id: t.id, v: t.ref.v + 7, data: { ...t.ref.data, regalo: 'Carbon' } })
        error = 'El API aceptó el cambio (no debería ocurrir).'
      } catch (e) {
        const m = (e as Error).message
        code = /cambió|versión/i.test(m) ? '409 Conflict' : 'Rechazado'
        error = m
      }
      const after = await getBoard()
      const u = after.tickets.find((x) => x.id === t.id)
      const result = {
        id: t.id,
        code,
        error,
        before: t.ref.hash,
        after: u?.ref.hash ?? '',
        beforeLive: t.live?.hash ?? '',
        afterLive: u?.live?.hash ?? '',
      }
      setBlocked(result)
      if (code !== '200' && result.before === result.after && result.beforeLive === result.afterLive)
        setShield({ id: t.id, code })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      await refresh()
      setBusy(false)
    }
  }

  const same = blocked && blocked.before === blocked.after && blocked.beforeLive === blocked.afterLive
  return (
    <section className="paper grinch" aria-label="Ataque del Grinch">
      {scenes.length > 0 && createPortal(<GrinchShow scenes={scenes} done={() => setScenes([])} />, document.body)}
      {shield &&
        createPortal(<BlockShow id={shield.id} code={shield.code} done={() => setShield(null)} />, document.body)}
      <div className="row">
        <div>
          <span className="micro">Laboratorio de Guardian</span>
          <h2>Ataque del Grinch</h2>
        </div>
      </div>
      <div className="pills" role="tablist" aria-label="Tipo de ataque">
        {['Por la terminal', 'Por un botón', 'Intento bloqueado'].map((n, i) => (
          <button key={n} role="tab" aria-selected={mode === i} onClick={() => setMode(i)}>
            {n}
          </button>
        ))}
      </div>

      {mode === 0 && (
        <div className="grinchBody">
          <p>
            El Grinch entra directo a DynamoDB con la consola, sin pasar por la app: cambia la bicicleta de{' '}
            <b>{MODIFY}</b> por carbón y borra <b>{DELETE}</b>. Mientras este modo está abierto, Guardian se
            consulta cada 5 s.
          </p>
          <Code text={commands} />
          <div className="row wrap">
            <button
              className="btn red"
              onClick={() => {
                base.current = new Set(board.incidents.filter((e) => !e.closed).map((e) => e.key))
                setFound(null)
                setSince(Date.now())
              }}
            >
              <Terminal size={16} /> Ya ataqué
            </button>
            {since !== null && (
              <span className={'timer' + (found ? ' hit' : '')} aria-live="polite">
                {found
                  ? `Detectado en ${secs(found.ms)} · ${found.ids.join(', ')}`
                  : `Esperando al Grinch… ${secs(Date.now() - since + tick * 0)}`}
              </span>
            )}
          </div>
        </div>
      )}

      {mode === 1 && (
        <div className="grinchBody">
          <p>
            La app hace el ataque por ti sobre la copia operativa. La versión autorizada no se toca. Elige qué
            hará el Grinch:
          </p>
          <div className="choices grinchKinds" role="radiogroup" aria-label="Qué hace el Grinch">
            {['Ambos', 'Robar regalos (eliminación)', 'Cambiar a carbón (modificación)'].map((n, i) => (
              <button key={n} role="radio" aria-checked={kind === i} onClick={() => setKind(i)}>
                {n}
              </button>
            ))}
          </div>
          <datalist id="grinchIds">
            {free.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ref.data!.nombre} {t.ref.data!.apellido} · {show(t.ref.data!.regalo)} · {t.ref.data!.ciudad}
              </option>
            ))}
          </datalist>
          <div className="grinchIds">
            {kind !== 1 && (
              <label>
                Cambiar a carbón
                <input list="grinchIds" value={modId} onChange={(e) => setModId(e.target.value)} />
                <small>{a ? `${a.ref.data!.nombre} · ${show(a.ref.data!.regalo)}` : 'ID no disponible'}</small>
              </label>
            )}
            {kind !== 2 && (
              <label>
                Robar
                <input list="grinchIds" value={delId} onChange={(e) => setDelId(e.target.value)} />
                <small>{b ? `${b.ref.data!.nombre} · ${show(b.ref.data!.regalo)}` : 'ID no disponible'}</small>
              </label>
            )}
          </div>
          <button className="btn red" disabled={busy} onClick={launch}>
            <FlaskConical size={16} /> Lanzar ataque
          </button>
        </div>
      )}

      {mode === 2 && (
        <div className="grinchBody">
          <p>
            El Grinch usa el API con una versión falsa para cambiar la bicicleta de {MODIFY} por carbón. La
            escritura es condicional: si la versión no coincide con la vigente, la base no se toca.
          </p>
          <button className="btn red" disabled={busy} onClick={attempt}>
            <ShieldCheck size={16} /> Intentar el cambio
          </button>
          {blocked && (
            <div className={'verdict' + (same ? ' ok' : ' bad')} key={blocked.before + blocked.code + String(shield)}>
              <h3>{same ? 'Intento bloqueado: la base no cambió' : 'Atención: el registro cambió'}</h3>
              <p>
                {blocked.id} · {blocked.code} · «{blocked.error}»
              </p>
              <dl>
                <dt>SHA-256 antes</dt>
                <dd>{short(blocked.before)}</dd>
                <dt>SHA-256 después</dt>
                <dd>
                  {short(blocked.after)} <span className="vMatch">{same ? '✓ idénticos' : '✗ distintos'}</span>
                </dd>
              </dl>
            </div>
          )}
        </div>
      )}

      {msg && (
        <p className={'grinchMsg' + (msg.ok ? '' : ' bad')} role="status">
          {!msg.ok && <TriangleAlert size={16} />} {msg.text}
        </p>
      )}
    </section>
  )
}
