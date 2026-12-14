import { Welcome } from './Welcome'
import { SoundControls, SoundProvider, useSound } from './Music'
import { RoomGust, SnowPassage } from './SnowPassage'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import {
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Gift,
  LayoutGrid,
  Earth,
  ListFilter,
  Plus,
  Search,
  ShieldCheck,
  Snowflake,
  ScanLine,
  Clapperboard,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Bell,
  Ellipsis,
  ArrowDownToLine,
} from 'lucide-react'
import { type Board, type Ticket, states } from '../../backend/shared/model'
import {
  Brand,
  Faculty,
  Room,
  Count,
  Confetti,
  IconArt,
  labels,
  Santa,
  Snow,
  Select,
  Status,
  show,
  norm,
  num,
  flags,
} from './ui'
import { getBoard, act, cloud, login } from './api'
import { Details, GiftForm, Guardian, Reports, Simulator, download, type Run } from './panels'
import './style.css'
import './workshop.css'
const loadAtlas = () => import('./atlas/Atlas')
const Atlas = lazy(loadAtlas)
function prepareAtlas() {
  void loadAtlas()
    .then((module) => module.preparePlanet())
    .catch(() => {})
}
const nav = ['Resumen', 'Solicitudes', 'Guardian', 'Reportes']
const icons = [LayoutGrid, Gift, ShieldCheck, ChartNoAxesCombined]
type Popup = { type: 'details' | 'edit'; t: Ticket } | { type: 'new' | 'simulate' } | null
const days = Math.max(0, Math.ceil((Date.parse('2026-12-25T00:00:00-05:00') - Date.now()) / 86400000))
function SignIn() {
  const [error, set] = useState('')
  return (
    <main className="login">
      <SoundControls />
      <form
        className="paper stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          try {
            await login(String(data.get('username')), String(data.get('password')))
            location.reload()
          } catch {
            set('Verifica tus credenciales y conexión.')
          }
        }}
      >
        <div className="identity">
          <Brand />
          <Faculty />
        </div>
        <h2>Acceso al taller</h2>
        <label>
          Usuario
          <input autoComplete="username" name="username" required />
        </label>
        <label>
          Contraseña
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary">Iniciar sesión</button>
      </form>
    </main>
  )
}
function App({ motionOn, flip, replay }: { motionOn: boolean; flip: () => void; replay: () => void }) {
  const play = useSound()
  const [gust, blow] = useState(0)
  const [board, set] = useState<Board | null>(null),
    [screen, view] = useState(0),
    [popup, open] = useState<Popup>(null)

  const [trip, setTrip] = useState({ id: '', serial: 0 })
  function track(t: Ticket) {
    setTrip((prev) => ({ id: t.id, serial: prev.serial + 1 }))
    navigate(0)
  }
  const [query, search] = useState(''),
    [state, filter] = useState(''),
    [country, choose] = useState(''),
    [page, go] = useState(0),
    [menu, toggle] = useState(false)
  const [report, reportTo] = useState<{
    expected: string
    observed: string
    count: number
    total: number
    at: string
    issues: string[]
  } | null>(null)
  const [busy, work] = useState(false),
    [fault, fail] = useState(''),
    [notice, say] = useState({ msg: '', error: false }),
    [party, fire] = useState(0)
  const timer = useRef(0),
    stamp = useRef(0),
    lock = useRef(false)
  async function refresh() {
    const n = ++stamp.current
    try {
      const b = await getBoard()
      if (n === stamp.current) {
        set(b)
        fail('')
      }
    } catch {
      if (n === stamp.current)
        fail('No se pudo leer el taller. Revisa la conexión o la referencia autorizada.')
    }
  }
  useEffect(() => {
    refresh()
    const t = setInterval(() => {
      if (!document.hidden && !lock.current) refresh()
    }, 20000)
    return () => clearInterval(t)
  }, [])
  function toast(msg: string, error = false) {
    clearTimeout(timer.current)
    say({ msg, error })
    timer.current = window.setTimeout(() => say({ msg: '', error: false }), 3700)
  }
  function navigate(i: number, c = '', userAction = true) {
    if (i !== screen) {
      if (userAction) play('turn', i)
      if (location.hash === '#mapa') history.replaceState(null, '', location.pathname + location.search)
      if (motionOn) blow((n) => n + 1)
    }
    if (i !== 0 && trip.id) setTrip({ id: '', serial: trip.serial + 1 })
    view(i)
    open(null)
    toggle(false)
    search('')
    filter('')
    choose(c)
    go(0)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const run: Run = async (a, message) => {
    if (lock.current) return false
    lock.current = true
    work(true)
    try {
      const result = await act(a)
      await refresh()
      reportTo(a.op === 'audit' ? result : null)
      if (a.op === 'restore' || (a.op === 'simulate' && a.auto)) play('restore')
      else if (a.op === 'simulate' || (a.op === 'audit' && result.count > 0)) play('warning')
      else play('success')
      if (a.op === 'simulate') {
        navigate(2, '', false)
        if (a.auto) fire((p) => p + 1)
      }
      if (a.op === 'create') {
        navigate(1, '', false)
        search(result.id)
      }
      if (a.op === 'restore') fire((p) => p + 1)
      toast(a.op === 'audit' ? message + ' · ' + result.count + ' con incidencias' : message)
      return true
    } catch (e) {
      const msg = (e as Error).message
      play('warning')
      toast(msg, true)
      if (document.querySelector('dialog[open]'))
        window.dispatchEvent(new CustomEvent('form-error', { detail: msg }))
      await refresh()
      return false
    } finally {
      work(false)
      lock.current = false
    }
  }
  const tickets = board?.tickets ?? []
  const pending = tickets.filter((t) => t.problem)
  const statusCount = states.map((s) => tickets.filter((t) => t.ref.data!.estado_entrega === s).length)
  const matches = useMemo(
    () =>
      tickets.filter((t) => {
        const g = t.ref.data!
        return (
          (!query ||
            norm([t.id, g.nombre, g.apellido, show(g.regalo), show(g.pais), g.ciudad].join(' ')).includes(
              norm(query).trim(),
            )) &&
          (!state || g.estado_entrega === state) &&
          (!country || g.pais === country)
        )
      }),
    [tickets, query, state, country],
  )
  const size = screen === 0 ? 6 : 12,
    last = Math.max(0, Math.ceil(matches.length / size) - 1),
    cur = Math.min(page, last)
  const countries = [...new Set(tickets.map((t) => t.ref.data!.pais))].sort()
  const simulate = () => open({ type: 'simulate' })
  const close = () => open(null)

  if (!board)
    return (
      <div className={motionOn ? 'start' : 'start still'}>
        <Brand />
        {fault ? (
          <button className="btn" onClick={refresh}>
            {fault} Reintentar
          </button>
        ) : (
          <span className="loader" />
        )}
      </div>
    )
  const items = [
    ['Solicitudes', tickets.length],
    ['En preparación', statusCount[1]],
    ['Enviados', statusCount[3]],
    ['Entregados', statusCount[4]],
  ] as const
  return (
    <MotionConfig
      reducedMotion={motionOn ? 'never' : 'always'}
      transition={motionOn ? undefined : { duration: 0 }}
    >
      <div className={motionOn ? 'workshop animated' : 'workshop still'} data-busy={busy}>
        <div className="winter" aria-hidden />
        <div className="flurries" aria-hidden>
          <Snow active={motionOn} shimmer />
        </div>
        {gust > 0 && <RoomGust key={gust} />}
        <header>
          <div className="container bar">
            <div className="identity">
              <button aria-label="Polo Norte" onClick={() => navigate(0)}>
                <Brand />
              </button>
              <Faculty />
            </div>
            <nav aria-label="Taller">
              {nav.map((s, i) => {
                const I = icons[i]
                return (
                  <button
                    key={s}
                    onClick={() => navigate(i)}
                    aria-current={screen === i ? 'page' : undefined}
                  >
                    <I size={18} />
                    {s}
                    {i === 2 && pending.length > 0 && <em>{pending.length}</em>}
                    {screen === i && (
                      <motion.span
                        className="underline"
                        layoutId="active"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                  </button>
                )
              })}
            </nav>
            <div className="tools">
              <button
                className="square replay"
                aria-label="Repetir presentación"
                title="Repetir presentación"
                onClick={replay}
              >
                <Clapperboard size={19} />
              </button>
              <SoundControls />
              <button
                className="square effects"
                aria-label={motionOn ? 'Pausar animaciones' : 'Activar animaciones'}
                aria-pressed={motionOn}
                title={motionOn ? 'Pausar animaciones' : 'Activar animaciones'}
                onClick={flip}
              >
                <Snowflake size={20} />
              </button>
              <button
                className="square bell"
                aria-label="Avisos de Guardian"
                title="Avisos de Guardian"
                onClick={() => navigate(2)}
              >
                <Bell size={20} />
                {pending.length > 0 && <i />}
              </button>
              <button
                className="profile"
                aria-expanded={menu}
                aria-label="Perfil"
                onClick={() => toggle(!menu)}
              >
                <Santa />
                <span className="profileName">
                  Santa Claus<small>{board.source}</small>
                </span>
                <ChevronDown size={15} />
              </button>
              {menu && (
                <>
                  <button className="dismiss" aria-label="Cerrar menú" onClick={() => toggle(false)} />
                  <div className="paper menu">
                    <b>{board.actor}</b>
                    <span>{board.source}</span>
                    <button onClick={replay}>Ver presentación</button>
                    <button onClick={flip}>{motionOn ? 'Pausar' : 'Activar'} animaciones</button>
                    <button
                      onClick={() => {
                        toggle(false)
                        refresh()
                      }}
                    >
                      Actualizar datos
                    </button>
                    {cloud && (
                      <button
                        onClick={() => {
                          sessionStorage.clear()
                          location.reload()
                        }}
                      >
                        Cerrar sesión
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="container">
          {fault && (
            <button className="notice fill" onClick={refresh}>
              {fault} <RefreshCw size={16} />
            </button>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: motionOn ? 12 : 0 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: motionOn ? -6 : 0 }}
              transition={{ duration: motionOn ? 0.22 : 0 }}
            >
              {screen === 0 && (
                <Suspense
                  fallback={
                    <div className="loadingAtlas">
                      <span className="loader" />
                      Preparando el globo…
                    </div>
                  }
                >
                  <Atlas
                    key={trip.serial}
                    targetId={trip.id}
                    workshop={() =>
                      document
                        .getElementById('taller')
                        ?.scrollIntoView({ behavior: motionOn ? 'smooth' : 'instant' })
                    }
                    tickets={tickets}
                    motionOn={motionOn}
                    details={(t) => open({ type: 'details', t })}
                    requests={(c) => navigate(1, c)}
                  />
                </Suspense>
              )}
              {screen === 0 && <div id="taller" />}
              <Room
                screen={screen}
                title={screen === 0 ? 'Taller de Santa' : nav[screen]}
                subtitle={
                  [
                    <>
                      {days
                        ? 'Falta' + (days === 1 ? ' un día' : 'n ' + days + ' días') + ' para Navidad'
                        : '¡Feliz Navidad!'}
                      <span>✦</span>
                      <button className="mapLink" onClick={() => navigate(0)} title="Explorar el mapa en 3D">
                        <Earth size={16} />
                        {countries.length} países
                      </button>
                    </>,
                    'Destinatarios, regalos y estado de cada entrega.',
                    'Integridad y recuperación de solicitudes.',
                    'Última versión autorizada de las solicitudes activas.',
                  ][screen]
                }
              >
                {screen < 3 && (
                  <>
                    {screen < 2 ? (
                      <button className="btn red" onClick={() => open({ type: 'new' })}>
                        <Plus size={18} />
                        Nueva solicitud
                      </button>
                    ) : (
                      <button
                        className="btn glass"
                        onClick={() => run({ op: 'audit' }, 'Verificación completada')}
                      >
                        <ScanLine size={17} />
                        Verificar datos
                      </button>
                    )}
                    {screen !== 1 && board.simulation && (
                      <button className={screen === 2 ? 'btn red' : 'btn glass'} onClick={simulate}>
                        <FlaskConical size={17} />
                        Simular incidente
                      </button>
                    )}
                  </>
                )}
              </Room>
              {screen === 0 && (
                <section className="metrics">
                  {items.map(([label, n], i) => (
                    <motion.button
                      key={label}
                      className={'metric m' + i}
                      initial={motionOn ? { opacity: 0, y: 14 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: motionOn ? 0.08 * i : 0 }}
                      whileHover={motionOn ? { y: -4 } : undefined}
                      whileTap={motionOn ? { scale: 0.97 } : undefined}
                      onClick={() => {
                        navigate(1)
                        filter(i ? states[[0, 1, 3, 4][i]] : '')
                      }}
                    >
                      <div>
                        <span>{label}</span>
                        <strong>
                          <Count value={n} />
                        </strong>
                      </div>
                      <IconArt index={i} />
                    </motion.button>
                  ))}
                </section>
              )}
              {screen !== 2 && pending.length > 0 && (
                <button onClick={() => navigate(2)} className="alertbar">
                  <AlertTriangle size={18} />
                  {pending.length} {pending.length === 1 ? 'solicitud bloqueada' : 'solicitudes bloqueadas'}{' '}
                  por Guardian <ArrowRight size={17} />
                </button>
              )}
              {screen === 2 ? (
                <Guardian report={report} board={board} run={run} />
              ) : screen === 3 ? (
                <Reports all={tickets} filter={(c) => navigate(1, c)} />
              ) : (
                <section className="paper records">
                  <div className="tableTools">
                    <h2>{screen === 0 ? 'Solicitudes de regalos' : 'Todas las solicitudes'}</h2>
                    <div className="flex filters">
                      <label className="search">
                        <Search size={17} />
                        <input
                          type="search"
                          aria-label="Buscar solicitudes"
                          placeholder="Buscar nombre, ID o regalo"
                          value={query}
                          onChange={(e) => {
                            search(e.target.value)
                            go(0)
                          }}
                        />
                      </label>
                      <div className="statusFilter">
                        <ListFilter size={16} />
                        <Select
                          aria-label="Estado"
                          value={state}
                          onChange={(e) => {
                            filter(e.target.value)
                            go(0)
                          }}
                        >
                          <option value="">Todos los estados</option>
                          {states.map((s, i) => (
                            <option value={s} key={s}>
                              {labels[i]}
                            </option>
                          ))}
                        </Select>
                      </div>
                      {screen === 1 && (
                        <Select
                          aria-label="País"
                          value={country}
                          onChange={(e) => {
                            choose(e.target.value)
                            go(0)
                          }}
                        >
                          <option value="">Todos los países</option>
                          {countries.map((c) => (
                            <option key={c} value={c}>
                              {show(c)}
                            </option>
                          ))}
                        </Select>
                      )}
                      <button
                        className="square export"
                        title="Descargar vista autorizada"
                        aria-label="Exportar solicitudes"
                        onClick={() =>
                          download(
                            matches.map((t) => ({ id_solicitud: t.id, ...t.ref.data })),
                            'solicitudes',
                          )
                        }
                      >
                        <ArrowDownToLine size={17} />
                      </button>
                    </div>
                  </div>
                  <div className="table">
                    <table>
                      <thead>
                        <tr>
                          {['ID', 'Destinatario', 'Ubicación', 'Regalo', 'Cant.', 'Estado', ''].map((s) => (
                            <th key={s}>{s}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody
                        key={[cur, state, country].join('-')}
                        className={query ? 'searching' : undefined}
                      >
                        {matches.slice(cur * size, (cur + 1) * size).map((t, i) => {
                          const g = t.ref.data!
                          const details = () => open({ type: 'details', t })
                          return (
                            <tr
                              key={t.id}
                              style={{ animationDelay: i * 32 + 'ms' }}
                              onClick={details}
                              className={t.problem ? 'bad' : ''}
                            >
                              <td className="id">{t.id}</td>
                              <td>
                                <div className="person">
                                  <i className={'a' + (Number(t.id.slice(4)) % 6)}>
                                    {(g.nombre[0] + g.apellido[0]).toUpperCase()}
                                  </i>
                                  <div>
                                    <b>
                                      {g.nombre} {g.apellido}
                                    </b>
                                    <small>{g.edad} años</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div className="place">
                                  <span>{flags[g.pais]}</span>
                                  {g.ciudad}, {show(g.pais)}
                                </div>
                              </td>
                              <td>{t.live?.data ? show(t.live.data.regalo) : 'Eliminado'}</td>
                              <td>{t.live?.data?.cantidad ?? '—'}</td>
                              <td>
                                <Status value={g.estado_entrega} blocked={t.problem} />
                              </td>
                              <td>
                                <button
                                  className="square more"
                                  aria-label={'Abrir ' + t.id}
                                  onClick={details}
                                >
                                  <Ellipsis size={19} />
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!matches.length && (
                    <div className="empty">
                      <Search />
                      No hay solicitudes con esos filtros.
                      <button className="link" onClick={() => navigate(screen)}>
                        Limpiar filtros
                      </button>
                    </div>
                  )}
                  <div className="row pager">
                    <span>
                      {matches.length ? cur * size + 1 : 0} – {Math.min((cur + 1) * size, matches.length)} de{' '}
                      {num(matches.length)}
                    </span>
                    {screen === 0 ? (
                      <button className="link" onClick={() => navigate(1)}>
                        Ver todas <ArrowRight size={15} />
                      </button>
                    ) : (
                      <div className="flex">
                        <button
                          aria-label="Anterior"
                          className="square"
                          disabled={!cur}
                          onClick={() => go(cur - 1)}
                        >
                          <ChevronLeft size={17} />
                        </button>
                        {cur + 1} / {last + 1}
                        <button
                          aria-label="Siguiente"
                          className="square"
                          disabled={cur === last}
                          onClick={() => go(cur + 1)}
                        >
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
          <footer className="row">
            <span>Polo Norte · E01 · Quien es JSON</span>
            <span>
              <ShieldCheck size={15} /> Guardian {pending.length ? 'en alerta' : 'activo'}
            </span>
          </footer>
        </main>
        {popup?.type === 'simulate' && <Simulator close={close} all={tickets} run={run} />}
        {(popup?.type === 'edit' || popup?.type === 'new') && (
          <GiftForm close={close} ticket={popup.type === 'edit' ? popup.t : undefined} run={run} />
        )}
        {popup?.type === 'details' && (
          <Details
            track={() => track(popup.t)}
            close={close}
            run={run}
            t={popup.t}
            review={() => navigate(2)}
            edit={() => open({ type: 'edit', t: popup.t })}
          />
        )}
        {busy && <div className="saving" />}
        <AnimatePresence>
          {notice.msg && (
            <motion.div
              role="status"
              className={'toast ' + (notice.error ? 'error' : '')}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              {notice.error ? <AlertTriangle size={19} /> : <CheckCircle2 size={19} />}
              {notice.msg}
            </motion.div>
          )}
        </AnimatePresence>
        {party > 0 && <Confetti active={motionOn} key={party} />}
      </div>
    </MotionConfig>
  )
}
function Root() {
  const [welcome, showWelcome] = useState(() => sessionStorage.getItem('entered') !== 'yes')
  const [motionOn, effects] = useState(() =>
    localStorage.effects
      ? localStorage.effects === 'on'
      : !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const play = useSound()
  const [passing, pass] = useState(false)
  function flip() {
    localStorage.effects = motionOn ? 'off' : 'on'
    effects(!motionOn)
  }
  const arrive = useCallback(() => {
    sessionStorage.setItem('entered', 'yes')
    showWelcome(false)
  }, [])
  const finish = useCallback(() => pass(false), [])
  function enter() {
    if (passing) return
    prepareAtlas()
    if (!motionOn) {
      play('open')
      arrive()
      return
    }
    play('travel')
    pass(true)
  }
  return (
    <>
      <div inert={passing}>
        {welcome ? (
          <Welcome enter={enter} moving={motionOn} flip={flip} />
        ) : cloud && !sessionStorage.getItem('session') ? (
          <SignIn />
        ) : (
          <App
            motionOn={motionOn}
            flip={flip}
            replay={() => {
              window.scrollTo(0, 0)
              play('turn')
              showWelcome(true)
            }}
          />
        )}
      </div>
      {passing && <SnowPassage covered={arrive} done={finish} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <SoundProvider>
    <Root />
  </SoundProvider>,
)
