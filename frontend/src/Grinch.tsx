import { useEffect, useRef, useState } from 'react'
import { Check, Copy, FlaskConical, ShieldCheck, Terminal, TriangleAlert } from 'lucide-react'
import type { Board, Ticket } from '../../backend/shared/model'
import { act, getBoard } from './api'
import { show } from './ui'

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
  const base = useRef<Set<string>>(new Set())
  const [a, b] = pickTargets(board.tickets)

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
    if (!a) return
    setBusy(true)
    setMsg(null)
    try {
      if (!board.simulation) throw Error('La simulación está desactivada en este despliegue (EnableSimulation=false).')
      await act({
        op: 'simulate',
        targets: [
          { id: a.id, v: a.ref.v, kind: 'modify' },
          ...(b ? [{ id: b.id, v: b.ref.v, kind: 'delete' as const }] : []),
        ],
      })
      setMsg({ ok: true, text: `Ataque lanzado sobre ${a.id}${b ? ' y ' + b.id : ''}. Guardian ya lo registró abajo.` })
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
      setBlocked({
        id: t.id,
        code,
        error,
        before: t.ref.hash,
        after: u?.ref.hash ?? '',
        beforeLive: t.live?.hash ?? '',
        afterLive: u?.live?.hash ?? '',
      })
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
            La app hace el ataque por ti: modifica <b>{a ? `${a.id} (${show(a.ref.data!.regalo)})` : '—'}</b>
            {b && (
              <>
                {' '}
                y elimina <b>{b.id}</b>
              </>
            )}{' '}
            en la copia operativa. La versión autorizada no se toca.
          </p>
          <button className="btn red" disabled={busy || !a} onClick={launch}>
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
            <div className={'verdict' + (same ? ' ok' : ' bad')}>
              <h3>{same ? 'Intento bloqueado: la base no cambió' : 'Atención: el registro cambió'}</h3>
              <p>
                {blocked.id} · {blocked.code} · «{blocked.error}»
              </p>
              <dl>
                <dt>SHA-256 antes</dt>
                <dd>{short(blocked.before)}</dd>
                <dt>SHA-256 después</dt>
                <dd>
                  {short(blocked.after)} {same ? '✓ idénticos' : '✗ distintos'}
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
