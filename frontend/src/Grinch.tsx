import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDown,
  ShieldAlert,
  ShieldCheck,
  Radio,
  TriangleAlert,
  Flame,
  PackageMinus,
  Layers,
} from 'lucide-react'
import type { Board, Ticket } from '../../backend/shared/model'
import { act, ApiError, getBoard } from './api'
import { IconArt, show } from './ui'

import { useSound } from './Music'
import { GuardScene } from './GuardScene'
import './guardian-lab.css'
const MODIFY = 'NAV-0129',
  DELETE = 'NAV-0002'

export const short = (h?: string | null) =>
  h && h.length > 20 ? h.slice(0, 8) + '…' + h.slice(-8) : (h ?? '—')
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
export function GrinchShow({ scenes, done, moving }: { moving: boolean; scenes: Scene[]; done: () => void }) {
  const [i, step] = useState(0)
  const reduced = !moving
  const s = scenes[i]
  useEffect(() => {
    const t = setTimeout(
      () => (i + 1 < scenes.length ? step(i + 1) : done()),
      reduced ? 2600 : s?.kind === 'delete' ? 4600 : 4400,
    )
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
            <img
              className="gGrinch"
              src="/grinch/grinch-jala.webp"
              alt=""
              aria-hidden
              width={360}
              height={553}
            />
          </div>
        </div>
      )}
      {!reduced && s.kind === 'modify' && (
        <div className="gMorph">
          <img
            className="gRise"
            src="/grinch/grinch-manos.webp"
            alt=""
            aria-hidden
            width={420}
            height={746}
          />
          <span className="gAura" aria-hidden />
          <span className="gGift">
            <IconArt index={0} />
          </span>
          <img className="gCoal" src="/grinch/carbon.webp" alt="" aria-hidden width={318} height={320} />
          <span className="gSpark" aria-hidden />
        </div>
      )}{' '}
      {reduced && <img className="gStill" src="/grinch/grinch.webp" alt="" aria-hidden />}
      <div className="gTitle">
        <span className="gOh">¡Oh no!</span>
        <span className="gSub">{caption}</span>
      </div>
      <button className="gSkip" onClick={done}>
        Saltar
      </button>
    </div>
  )
}

/* Intento bloqueado: la mano del Grinch entra, intenta agarrar el saco, choca con el escudo de Guardian (409) y se retira. */
export function BlockShow({
  id,
  code,
  done,
  moving,
}: {
  moving: boolean
  id: string
  code: string
  done: () => void
}) {
  const reduced = !moving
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
            <path
              className="bOk"
              d="M66 122 L90 146 L136 98"
              fill="none"
              stroke="#9be36a"
              strokeWidth="14"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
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

export function GrinchLab({
  board,
  refresh,
  watch,
  moving,
}: {
  moving: boolean
  board: Board
  refresh: () => Promise<void>
  watch: (fast: boolean) => void
}) {
  const play = useSound()
  const [choice, setMode] = useState(1)
  const mode = board.simulation ? choice : 0
  const [auto, repair] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [blocked, setBlocked] = useState<null | {
    id: string
    code: string
    error: string
    before: string
    after: string
    problem: boolean
    beforeLive: string
    afterLive: string
  }>(null)
  /* Medir desde que se inicia la observación, sin enviar escrituras. */
  const [since, setSince] = useState<number | null>(null)
  const [found, setFound] = useState<{ ms: number; ids: string[] } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  /* Animación del escudo cuando el API rechaza la escritura y el hash no cambió. */
  const [shield, setShield] = useState<null | { id: string; code: string }>(null)
  const base = useRef<Set<string>>(new Set())
  const [defA, defB] = pickTargets(board.tickets)
  const free = board.tickets.filter((t) => !t.problem && t.live)
  /* Por un botón: tipo de ataque (0 ambos, 1 robar, 2 carbón) e IDs elegidos. */
  const [kind, setKind] = useState(defB ? 0 : 2)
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
    if (fresh.length && moving) {
      play('warning')
      setScenes(
        fresh
          .filter((e) => e.kind === 'Modificación' || e.kind === 'Eliminación')
          .map((e) => ({
            kind: (e.kind === 'Eliminación' ? 'delete' : 'modify') as Kind,
            id: e.id,
            gift: e.expected.data?.regalo ?? 'regalo',
          }))
          .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'delete' ? -1 : 1)),
      )
    }
  }, [board, moving, play])

  useEffect(() => {
    watch(mode === 0 && since !== null && !found)
    return () => watch(false)
  }, [mode, since, found, watch])
  useEffect(() => {
    if (since === null || found) return
    const t = setInterval(() => setElapsed(Date.now() - since), 250)
    return () => clearInterval(t)
  }, [since, found])
  useEffect(() => {
    if (since === null || found) return
    const fresh = board.incidents.filter((e) => !base.current.has(e.key))
    if (fresh.length) setFound({ ms: Date.now() - since, ids: fresh.map((e) => e.id) })
  }, [board, since, found])

  async function launch() {
    if (!board.simulation || busy) return
    if (kind !== 1 && !a)
      return setMsg({ ok: false, text: 'Elige un ID válido y sin incidentes para cambiar a carbón.' })
    if (kind !== 2 && !b)
      return setMsg({ ok: false, text: 'Elige un ID válido y sin incidentes para robar.' })
    if (a && b && a.id === b.id) return setMsg({ ok: false, text: 'Usa dos solicitudes distintas.' })
    setBusy(true)
    setMsg(null)
    try {
      await act({
        op: 'simulate',
        auto,
        targets: [
          ...(a ? [{ id: a.id, v: a.ref.v, kind: 'modify' as const }] : []),
          ...(b ? [{ id: b.id, v: b.ref.v, kind: 'delete' as const }] : []),
        ],
      })
      const ids = [a?.id, b?.id].filter((id): id is string => !!id)
      if (auto) play('restore')
      setMsg({
        ok: true,
        text: auto
          ? 'Guardian restauró ' + ids.join(' y ') + '. Revisa el historial.'
          : 'Simulación registrada para ' + ids.join(' y ') + '.',
      })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      await refresh()
      setBusy(false)
    }
  }

  async function attempt() {
    if (!board.simulation || busy) return
    setBusy(true)
    setBlocked(null)
    setMsg(null)
    try {
      const before = await getBoard()
      const [t] = pickTargets(before.tickets)
      if (!t?.ref.data || !t.live) throw Error('Primero recupera una solicitud para hacer la prueba.')
      let conflict: ApiError | undefined
      try {
        // El servidor debe rechazar la versión obsoleta, incluso si llega una edición concurrente.
        await act({
          op: 'edit',
          id: t.id,
          v: t.ref.v > 1 ? t.ref.v - 1 : Number.MAX_SAFE_INTEGER,
          data: { ...t.ref.data, regalo: 'Carbón' },
        })
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 409) throw err
        conflict = err
      }
      if (!conflict) throw Error('La operación se aceptó. Verifica la solicitud antes de continuar.')
      const after = await getBoard()
      const u = after.tickets.find((x) => x.id === t.id)
      const result = {
        id: t.id,
        code: '409 Conflict',
        error: conflict.message,
        before: t.ref.hash,
        after: u?.ref.hash ?? '',
        problem: !u || u.problem,
        beforeLive: t.live.hash,
        afterLive: u?.live?.hash ?? '',
      }
      setBlocked(result)
      if (u && !u.problem && result.before === result.after && result.beforeLive === result.afterLive) {
        play('success')
        if (moving) setShield({ id: t.id, code: result.code })
      }
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      await refresh()
      setBusy(false)
    }
  }
  const same =
    blocked &&
    !blocked.problem &&
    blocked.before === blocked.after &&
    blocked.beforeLive === blocked.afterLive
  const openIds = board.incidents.filter((e) => !e.closed).map((e) => e.id)
  const problem = (!a && kind !== 1) || (!b && kind !== 2) || (a && b && a.id === b.id)
  const field = (
    title: string,
    selected: Ticket | undefined,
    value: string,
    change: (id: string) => void,
  ) => (
    <label>
      {title}
      <select value={value} onChange={(e) => change(e.target.value)} disabled={busy}>
        {!selected && <option value={value}>Elige otro pedido</option>}
        {free.map((t) => (
          <option key={t.id} value={t.id}>
            {t.id} · {show(t.ref.data!.regalo)} · {t.ref.data!.ciudad}
          </option>
        ))}
      </select>
      <small>
        {selected
          ? selected.ref.data!.nombre +
            ' · ' +
            selected.ref.data!.cantidad +
            ' × ' +
            show(selected.ref.data!.regalo)
          : 'El pedido debe estar disponible.'}
      </small>
    </label>
  )
  return (
    <section id="guardian-lab" tabIndex={-1} className="paper grinch" aria-label="Ataque del Grinch">
      {moving &&
        scenes.length > 0 &&
        createPortal(
          <GrinchShow moving={moving} scenes={scenes} done={() => setScenes([])} />,
          document.body,
        )}
      {moving &&
        shield &&
        createPortal(
          <BlockShow moving={moving} id={shield.id} code={shield.code} done={() => setShield(null)} />,
          document.body,
        )}
      <div className="labView">
        <div className="labBrand">
          <ShieldCheck size={15} /> Guardian · Taller de Santa
        </div>
        <GuardScene
          moving={moving}
          state={busy ? 'scan' : mode === 2 && same ? 'safe' : openIds.length ? 'alert' : 'watch'}
        />
        <strong>
          {busy
            ? 'Verificando…'
            : mode === 2 && same
              ? 'Cambio bloqueado'
              : openIds.length
                ? 'Despacho bloqueado'
                : 'Copia protegida'}
        </strong>
        <span>
          {board.source} · {board.tickets.length.toLocaleString('es-EC')} pedidos
        </span>
      </div>
      <div className="labForm">
        <span className="micro">Laboratorio de Guardian</span>
        <h2>Ataque del Grinch</h2>
        <div className="pills" role="tablist" aria-label="Tipo de ataque">
          {([1, 2, 0] as const).map(
            (i) =>
              (board.simulation || i === 0) && (
                <button
                  key={i}
                  role="tab"
                  disabled={busy}
                  aria-selected={mode === i}
                  onClick={() => {
                    if (mode === i) return
                    setMode(i)
                    setMsg(null)
                    setBlocked(null)
                    setSince(null)
                    setFound(null)
                  }}
                >
                  {['Monitor externo', 'Por un botón', 'Intento bloqueado'][i]}
                </button>
              ),
          )}
        </div>
        {mode === 0 && (
          <div className="grinchBody">
            <p>
              Pulsa Iniciar monitor antes de que el equipo comience la prueba externa. Guardian consulta los
              pedidos cada 5 segundos sin modificarlos. El cronómetro se detiene con el primer incidente
              nuevo.
            </p>
            <div className="row wrap">
              <button
                className="btn red"
                onClick={() => {
                  if (since !== null && !found) {
                    setSince(null)
                    return
                  }
                  base.current = new Set(board.incidents.map((e) => e.key))
                  setFound(null)
                  setElapsed(0)
                  setSince(Date.now())
                }}
              >
                <Radio size={16} /> {since !== null && !found ? 'Detener monitor' : 'Iniciar monitor'}
              </button>
              {since !== null && (
                <span className={'timer' + (found ? ' hit' : '')}>
                  {found
                    ? 'Detectado en ' + secs(found.ms) + ' · ' + found.ids.join(', ')
                    : 'Observando · ' + secs(elapsed)}
                </span>
              )}
            </div>
          </div>
        )}
        {mode === 1 && board.simulation && (
          <div className="grinchBody">
            <p>
              Elige qué pasará con los pedidos. Guardian conserva la última versión autorizada para
              recuperarlos.
            </p>
            <div className="labKinds" role="group" aria-label="Tipo de incidente">
              {[Layers, PackageMinus, Flame].map((Icon, i) => (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={kind === i}
                  onClick={() => {
                    setKind(i)
                    setMsg(null)
                  }}
                >
                  <Icon size={18} />
                  {['Ambos casos', 'Robar regalo', 'Cambiar a carbón'][i]}
                </button>
              ))}
            </div>
            <div className="labFields">
              {kind !== 1 && field('Cambiar a carbón', a, modId, setModId)}
              {kind !== 2 && field('Robar regalo', b, delId, setDelId)}
            </div>
            <label className="labAuto">
              <input
                type="checkbox"
                checked={auto}
                disabled={busy}
                onChange={(e) => repair(e.target.checked)}
              />{' '}
              Autorreparación de esta simulación
            </label>
            <div className="labRun">
              <button className="btn red" disabled={busy || !!problem} onClick={launch}>
                <ShieldAlert size={17} />
                {busy ? 'Verificando…' : 'Lanzar ataque'}
              </button>
              <small>
                {problem
                  ? a && b
                    ? 'Usa dos pedidos distintos.'
                    : 'Selecciona pedidos disponibles.'
                  : auto
                    ? 'Guardian recuperará los pedidos y dejará evidencia.'
                    : 'Cambia la copia operativa y bloquea el despacho hasta la recuperación.'}
              </small>
            </div>
          </div>
        )}
        {mode === 2 && board.simulation && (
          <div className="grinchBody">
            <p>
              Envía un cambio con una versión incorrecta. Guardian comprobará la respuesta de la API y las
              huellas de ambas copias antes y después.
            </p>
            <button className="btn red" disabled={busy || !defA} onClick={attempt}>
              <ShieldCheck size={16} />
              Intentar el cambio
            </button>
            {blocked && (
              <div className={'verdict ' + (same ? 'ok' : 'bad')}>
                <h3>
                  {same
                    ? 'Intento bloqueado. Las huellas coinciden.'
                    : 'El registro cambió durante la comprobación.'}
                </h3>
                <p>
                  {blocked.id} · {blocked.code} · {blocked.error}
                </p>
                <dl>
                  <dt>SHA-256 antes</dt>
                  <dd title={blocked.before}>{short(blocked.before)}</dd>
                  <dt>SHA-256 después</dt>
                  <dd title={blocked.after}>{short(blocked.after)}</dd>
                </dl>
              </div>
            )}
          </div>
        )}
        {msg && (
          <p className={'grinchMsg' + (msg.ok ? '' : ' bad')} role="status">
            {!msg.ok && <TriangleAlert size={16} />}
            {msg.text}
          </p>
        )}
        {openIds.length > 0 && (
          <button
            className="labEvidence"
            onClick={() =>
              document
                .getElementById('issue-' + openIds[0])
                ?.scrollIntoView({ block: 'center', behavior: moving ? 'smooth' : 'instant' })
            }
          >
            <ArrowDown size={16} />
            Ver los pedidos bloqueados
          </button>
        )}
      </div>
    </section>
  )
}
