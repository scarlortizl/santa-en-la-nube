import { useState } from 'react'
import {
  ArrowRight,
  Check,
  FileDown,
  FlaskConical,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Undo2,
  Gift as Box,
  Route,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  type Action,
  type Ticket,
  type Board,
  type Gift,
  type Incident,
  states,
} from '../../backend/shared/model'
import { Modal, Select, Status, labels, show, IconArt, num, Count } from './ui'
import { GrinchLab, short } from './Grinch'
import { Flag } from './Flag'
export type Run = (a: Action, message: string) => Promise<boolean>
export function GiftForm({ ticket, close, run }: { ticket?: Ticket; close: () => void; run: Run }) {
  const g = ticket?.ref.data
  return (
    <Modal
      title={ticket ? 'Editar solicitud' : 'Nueva solicitud'}
      eyebrow={ticket?.id || 'Taller de Santa'}
      close={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const f = Object.fromEntries(new FormData(e.currentTarget))
          const data = { ...f, edad: Number(f.edad), cantidad: Number(f.cantidad) } as Gift
          if (
            await run(
              ticket ? { op: 'edit', id: ticket.id, v: ticket.ref.v, data } : { op: 'create', data },
              ticket ? 'Cambios guardados' : 'Solicitud creada',
            )
          )
            close()
        }}
      >
        <section className="formGrid">
          {(
            [
              ['nombre', 'Nombre'],
              ['apellido', 'Apellido'],
              ['edad', 'Edad'],
              ['pais', 'País'],
              ['ciudad', 'Ciudad'],
              ['fecha_solicitud', 'Fecha de solicitud'],
              ['regalo', 'Regalo'],
              ['cantidad', 'Cantidad'],
            ] as const
          ).map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                autoFocus={k === 'nombre'}
                required
                maxLength={80}
                name={k}
                type={k === 'edad' || k === 'cantidad' ? 'number' : k === 'fecha_solicitud' ? 'date' : 'text'}
                min={k === 'cantidad' ? 1 : k === 'edad' ? 0 : undefined}
                max={k === 'edad' ? 18 : k === 'cantidad' ? 99 : undefined}
                defaultValue={
                  g?.[k] ??
                  (k === 'cantidad'
                    ? 1
                    : k === 'fecha_solicitud'
                      ? new Date().toLocaleDateString('sv-SE')
                      : '')
                }
              />
            </label>
          ))}
          <label className="wide">
            Estado de entrega
            <Select name="estado_entrega" defaultValue={g?.estado_entrega}>
              {states.map((s, i) => (
                <option value={s} key={s}>
                  {labels[i]}
                </option>
              ))}
            </Select>
          </label>
        </section>
        <div className="actions">
          <button type="button" className="btn" onClick={close}>
            Cancelar
          </button>
          <button className="btn primary">
            <Check size={17} />
            {ticket ? 'Guardar cambios' : 'Crear solicitud'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function Simulator({
  all,
  initial,
  run,
  close,
}: {
  all: Ticket[]
  initial?: string
  run: Run
  close: () => void
}) {
  const options = all.filter((t) => !t.problem)
  const [mode, set] = useState(0),
    [auto, setAuto] = useState(false)
  const [first, choose] = useState(initial ?? options[0]?.id)
  const [other, pick] = useState(options.find((t) => t.id !== first)?.id)
  const a = options.find((t) => t.id === first),
    b = options.find((t) => t.id === other)
  function selection(title: string, id: string | undefined, cb: (x: string) => void, skip?: string) {
    return (
      <label>
        {title}
        <Select value={id} onChange={(e) => cb(e.target.value)}>
          {options
            .filter((t) => t.id !== skip)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} · {t.ref.data!.nombre} {t.ref.data!.apellido} · {show(t.ref.data!.regalo)}
              </option>
            ))}
        </Select>
      </label>
    )
  }
  return (
    <Modal guardian eyebrow="Laboratorio de Guardian" title="Simular un incidente" close={close}>
      <p>
        Prueba la respuesta del taller. Se alterará la copia operativa y se conservará la última versión
        autorizada.
      </p>
      <div className="choices">
        {['Ambos casos', 'Modificación', 'Eliminación'].map((t, i) => (
          <button aria-pressed={i === mode} key={t} onClick={() => set(i)}>
            {t}
          </button>
        ))}
      </div>
      <div className="stack">
        {selection(mode === 2 ? 'Eliminar solicitud' : 'Cambiar regalo por carbón', first, (x) => {
          choose(x)
          if (other === x) pick(options.find((t) => t.id !== x)?.id)
        })}
        {!mode && selection('Eliminar solicitud', other, pick, first)}
      </div>
      <label className="switch">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
        <i />
        Autorreparación de esta simulación
      </label>
      <div className="notice">
        <TriangleAlert size={18} />
        {auto
          ? 'Guardian restaurará los datos y dejará la evidencia para tu revisión.'
          : 'Los pedidos afectados quedarán bloqueados hasta que los recuperes desde Guardian.'}
      </div>
      <div className="actions">
        <button className="btn" onClick={close}>
          Cancelar
        </button>
        <button
          className="btn red"
          disabled={!a || (!mode && !b)}
          onClick={() =>
            a &&
            run(
              {
                op: 'simulate',
                auto,
                targets: [
                  { id: a.id, v: a.ref.v, kind: mode === 2 ? 'delete' : 'modify' },
                  ...(!mode && b ? [{ id: b.id, v: b.ref.v, kind: 'delete' as const }] : []),
                ],
              },
              auto ? 'Guardian recuperó las solicitudes' : 'Guardian detectó el incidente',
            )
          }
        >
          <FlaskConical size={17} />
          Iniciar simulación
        </button>
      </div>
    </Modal>
  )
}
export function Details({
  t,
  close,
  edit,
  run,
  review,
  track,
}: {
  t: Ticket
  close: () => void
  edit: () => void
  run: Run
  review: () => void
  track: () => void
}) {
  const [deleting, set] = useState(false)
  const g = t.ref.data!,
    i = states.indexOf(g.estado_entrega)
  return (
    <Modal
      eyebrow={t.id + '   /   Versión ' + t.ref.v}
      title={deleting ? '¿Eliminar la solicitud?' : g.nombre + ' ' + g.apellido}
      close={close}
    >
      {deleting ? (
        <>
          <p>
            La baja de {g.nombre} quedará registrada como autorizada. Guardian respetará esta decisión y no
            repondrá el pedido.
          </p>
          <div className="actions">
            <button className="btn" onClick={() => set(false)}>
              Volver
            </button>
            <button
              className="btn red"
              onClick={async () => {
                if (await run({ op: 'remove', id: t.id, v: t.ref.v }, 'Baja autorizada registrada')) close()
              }}
            >
              Confirmar baja
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="detailGift">
            <IconArt index={0} />
            <div>
              <h3>
                {g.cantidad} × {show(g.regalo)}
              </h3>
              <span>
                {g.edad} años · {g.ciudad}, {show(g.pais)}
              </span>
            </div>
          </div>
          <button className="btn glass" onClick={track}>
            <Route size={17} />
            Ver recorrido de Santa
          </button>
          <div className="row">
            <Status value={g.estado_entrega} blocked={t.problem} />
            <span>{g.fecha_solicitud}</span>
          </div>
          {!t.problem && (
            <div className="track">
              {labels.map((l, j) => (
                <div key={l} className={j <= i ? 'complete' : ''}>
                  <i />
                  {l}
                </div>
              ))}
            </div>
          )}
          <Hash title="SHA-256 autorizado" value={t.ref.hash} />
          {t.problem ? (
            <button className="btn primary fill" onClick={review}>
              Revisar en Guardian <ArrowRight size={17} />
            </button>
          ) : (
            <div className="actions">
              <button aria-label="Eliminar" className="square danger" onClick={() => set(true)}>
                <Trash2 size={18} />
              </button>
              <button className="btn" onClick={edit}>
                Editar
              </button>
              {i < 4 && (
                <button
                  className="btn primary"
                  onClick={async () => {
                    if (await run({ op: 'advance', id: t.id, v: t.ref.v }, 'Estado actualizado')) close()
                  }}
                >
                  {['Preparar', 'Listo para envío', 'Despachar', 'Entregar'][i]} <ArrowRight size={15} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
function Hash({ title, value }: { title: string; value: string }) {
  return (
    <div className="hash">
      <b>{title}</b>
      <code>{value}</code>
    </div>
  )
}
export function download(item: unknown, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(item, null, 2)], { type: 'application/json' }))
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function Guardian({
  board,
  run,
  report,
  refresh,
  watch,
  moving,
}: {
  moving: boolean
  refresh: () => Promise<void>
  watch: (fast: boolean) => void
  report: {
    expected: string
    observed: string
    count: number
    total: number
    at: string
    issues: string[]
  } | null
  board: Board
  run: Run
}) {
  const pending = board.incidents.filter((e) => !e.closed),
    done = board.incidents.filter((e) => e.closed)
  const [view, set] = useState<Incident | null>(null)

  return (
    <div className="stack pane">
      <div className={'guardianSummary ' + (pending.length ? 'warning' : '')}>
        <IconArt index={3} />
        <div>
          <h2>
            {pending.length
              ? pending.length === 1
                ? '1 despacho bloqueado'
                : pending.length + ' despachos bloqueados'
              : 'El taller está protegido'}
          </h2>
          <p>
            {pending.length
              ? 'Revisa los cambios y restaura solo la información afectada.'
              : num(board.tickets.length) + ' solicitudes activas · ' + done.length + ' incidentes resueltos'}
          </p>
        </div>
      </div>
      {report && (
        <motion.div
          key={report.at}
          className="paper scan"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="row">
            <h3>
              {report.expected === report.observed ? 'Las huellas coinciden' : 'Diferencias detectadas'}
            </h3>
            <button className="link" onClick={() => download(report, 'verificacion')}>
              Descargar informe <FileDown size={16} />
            </button>
          </div>
          <p>
            {num(report.total)} solicitudes autorizadas · {report.count} diferencias ·{' '}
            {new Date(report.at).toLocaleTimeString('es-EC')}
          </p>
          <div className="digests">
            <Hash title="SHA-256 autorizado" value={report.expected} />
            <Hash title="SHA-256 operativo" value={report.observed} />
          </div>
        </motion.div>
      )}
      <GrinchLab board={board} refresh={refresh} watch={watch} moving={moving} />
      {pending.map((e) => {
        const r = e.expected.data!,
          a = e.actual?.data
        return (
          <motion.article
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            key={e.key}
            id={"issue-"+e.id}
            className="paper issue"
          >
            <div className="row">
              <div>
                <span className="micro">
                  {e.id} · {e.kind}
                </span>
                <h3>
                  {r.nombre} {r.apellido}
                </h3>
              </div>
              <Status value={r.estado_entrega} blocked />
            </div>
            <div className="compare">
              <div>
                <small>Copia operativa</small>
                <strong>{a ? a.cantidad + ' × ' + a.regalo : 'Registro eliminado'}</strong>
                <span>{e.observed?.slice(0, 14) ?? 'Sin datos'}</span>
              </div>
              <ArrowRight size={18} />
              <div>
                <small>Autorizada · v{e.expected.v}</small>
                <strong>
                  {r.cantidad} × {show(r.regalo)}
                </strong>
                <span>{e.expected.hash.slice(0, 14)}</span>
              </div>
            </div>

            <div className="row wrap">
              <button onClick={() => set(e)} className="link">
                Ver evidencia
              </button>
              <div className="flex">
                <button
                  className="btn"
                  onClick={() => run({ op: 'advance', id: e.id, v: e.expected.v }, 'Estado actualizado')}
                >
                  Intentar despacho
                </button>
                <button
                  className="btn primary"
                  onClick={() =>
                    run(
                      { op: 'restore', id: e.id, key: e.key },
                      'Solicitud recuperada e integridad verificada',
                    )
                  }
                >
                  <Undo2 size={16} />
                  Recuperar
                </button>
              </div>
            </div>
          </motion.article>
        )
      })}
      <div className="paper history">
        <div className="row">
          <h2>Historial de recuperación</h2>
          {done.length > 0 && (
            <button
              className="square"
              aria-label="Exportar evidencias"
              onClick={() => download(done, 'evidencias')}
            >
              <FileDown size={18} />
            </button>
          )}
        </div>
        {!done.length && <p>Aquí aparecerán las recuperaciones verificadas con su fecha y huella digital.</p>}
        {done.map((e) => (
          <button
            key={e.key}
            className={'historyLine k' + ['Modificación', 'Eliminación', 'Referencia comprometida'].indexOf(e.kind)}
            onClick={() => set(e)}
          >
            <ShieldCheck size={20} />
            <b>{e.id}</b>
            <span>{e.kind}</span>
            <span>{new Date(e.closed!).toLocaleString('es-EC')}</span>
            <strong>{e.reviewed ? 'Revisado' : e.by === 'Guardian' ? 'Autorreparado' : 'Verificado'}</strong>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
      {view && (
        <Modal
          guardian
          eyebrow={view.id + ' · ' + view.kind}
          title="Evidencia del incidente"
          close={() => set(null)}
        >
          <p className="evTimes">
            Detectado {new Date(view.detected).toLocaleString('es-EC')}
            {view.closed &&
              ` · recuperado en ${Math.max(0, Math.round((Date.parse(view.closed) - Date.parse(view.detected)) / 1000))} s`}
          </p>
          <div className="evidence">
            <div className="evHead">
              <span>Campo</span>
              <span>Versión autorizada (Confiable) · v{view.expected.v}</span>
              <span>Lo que hay ahora (Operativa)</span>
            </div>
            {Object.entries(view.expected.data!).map(([k, v]) => {
              const now = view.actual?.data?.[k as keyof Gift]
              const diff = String(now ?? '') !== String(v)
              return (
                <div key={k} className={diff ? 'diff' : ''}>
                  <span>{k.replace('_', ' ')}</span>
                  <b>{String(v)}</b>
                  <span>{now === undefined ? 'Registro eliminado' : String(now)}</span>
                </div>
              )
            })}
          </div>
          <dl className="evHashes">
            <dt>SHA-256 autorizado</dt>
            <dd>
              <code>{short(view.expected.hash)}</code>
            </dd>
            <dt>SHA-256 observado</dt>
            <dd>
              <code>{view.observed ? short(view.observed) : 'Registro ausente'}</code>{' '}
              {view.observed === view.expected.hash ? '✓ coinciden' : '✗ no coinciden'}
            </dd>
            {view.closed && (
              <>
                <dt>SHA-256 recuperado</dt>
                <dd>
                  <code>{short(view.verified)}</code>{' '}
                  {view.verified === view.expected.hash ? '✓ coincide con el autorizado' : '✗ no coincide'}
                </dd>
              </>
            )}
          </dl>
          {view.closed && (
            <p>
              Recuperado por {view.by} · {new Date(view.closed).toLocaleString('es-EC')}
            </p>
          )}
          {view.closed &&
            (view.reviewed ? (
              <p>
                Revisado por {view.reviewer} · {new Date(view.reviewed).toLocaleString('es-EC')}
              </p>
            ) : (
              <button
                className="btn fill"
                onClick={async () => {
                  if (await run({ op: 'review', key: view.key }, 'Revisión registrada')) set(null)
                }}
              >
                Confirmar revisión
              </button>
            ))}
          <button className="btn primary fill" onClick={() => download(view, view.id + '-evidencia')}>
            Descargar evidencia <FileDown size={17} />
          </button>
        </Modal>
      )}
    </div>
  )
}
export function Reports({ all, filter }: { all: Ticket[]; filter: (country: string) => void }) {
  const byCountry = new Map<string, number>()
  for (const {
    ref: { data: g },
  } of all)
    if (g) byCountry.set(g.pais, 1 + (byCountry.get(g.pais) || 0))
  const countries = [...byCountry].sort((a, b) => b[1] - a[1])
  return (
    <div className="pane">
      <div className="reportGrid">
        <div className="paper">
          <h2>Distribución por país</h2>
          {countries.map(([k, n], i) => (
            <button key={k} className="chartLine" onClick={() => filter(k)}>
              <span>
                <Flag name={k} /> {show(k)}
              </span>
              <div>
                <i style={{ width: (100 * n) / countries[0][1] + '%', animationDelay: i * 45 + 'ms' }} />
              </div>
              <b>{n}</b>
            </button>
          ))}
        </div>
        <div className="paper">
          <h2>Estados de entrega</h2>
          {states.map((s, i) => (
            <div key={s} className="row reportLine">
              <Status value={states[i]} />
              <b>
                <Count value={all.filter((t) => t.ref.data?.estado_entrega === s).length} />
              </b>
            </div>
          ))}
          <div className="row reportTotal">
            <Box />
            Regalos solicitados <b>{num(all.reduce((n, t) => n + t.ref.data!.cantidad, 0))}</b>
          </div>
        </div>
      </div>
    </div>
  )
}
