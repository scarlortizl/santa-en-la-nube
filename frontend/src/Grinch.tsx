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
        <img className="bArm" src="/grinch/mano-garra.webp" alt="" width={496} height={358} />
        <span className="bRipple" />
        <span className="bShield">
          <img src="/grinch/escudo.webp" alt="" width={274} height={386} />
          <svg className="bOkWrap" viewBox="0 0 200 240">
            <path className="bOk" d="M66 122 L90 146 L136 98" fill="none" stroke="#9be36a" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="bCode">{code.startsWith('409') ? '409' : '✕'}</span>
        <img className="bSack" src="/grinch/saco-regalos.webp" alt="" width={391} height={434} />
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
