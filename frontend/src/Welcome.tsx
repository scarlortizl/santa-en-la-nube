import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, UserRound, Pause, Play } from 'lucide-react'
import { SoundControls, useSound } from './Music'
import { prepareSnow } from './SnowPassage'
import { Badge } from './Badge'
import { cloud, login } from './api'
import './welcome.css'

const flakes = Array.from({ length: 36 }, (_, i) => ({
  left: ((i * 137.51) % 100) + '%',
  fontSize: 8 + ((i * 7) % 11),
  opacity: 0.25 + ((i * 3) % 11) * 0.05,
  animationDuration: 6 + ((i * 1.31) % 7) + 's',
  animationDelay: -((i * 2.17) % 12) + 's',
}))

export function Welcome({ enter, moving, flip }: { enter: () => void; moving: boolean; flip: () => void }) {
  const signedIn = cloud && !!sessionStorage.getItem('session')
  const auth = cloud && !signedIn
  const [back, showBack] = useState(false)
  const [fixed, pin] = useState(false)
  const [reveal, showPassword] = useState(false)
  const [remember, save] = useState(!!localStorage.elfName)
  const [help, hint] = useState(false)
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const play = useSound()
  const stage = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLElement>(null)
  function turn(next: boolean) {
    if (busy) return
    showBack(next)
    showPassword(false)
    hint(false)
    play('turn')
    if (next) {
      stage.current?.scrollIntoView({ block: 'center', behavior: moving ? 'smooth' : 'instant' })
    } else if (matchMedia('(max-width:760px)').matches) {
      front.current?.scrollIntoView({ block: 'start', behavior: moving ? 'smooth' : 'instant' })
    }
  }
  useEffect(() => {
    if (moving) prepareSnow()
  }, [moving])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || busy) return
      if (back) {
        turn(false)
        return
      }
      if (!auth) enter()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  })
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (signedIn) return enter()
    const form = e.currentTarget
    const name = (form.elements.namedItem('username') as HTMLInputElement).value.trim()
    if (auth) {
      wait(true)
      try {
        await login(name, (form.elements.namedItem('password') as HTMLInputElement).value)
      } catch {
        warn('Revisa el nombre, la clave y la conexión.')
        wait(false)
        return
      }
    }
    if (remember && name) localStorage.elfName = name
    else localStorage.removeItem('elfName')
    if (!cloud) sessionStorage.elfAlias = name
    form.reset()
    enter()
  }
  return (
    <div
      className={'welcome ' + (moving ? 'animated' : 'still')}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return
        e.currentTarget.style.setProperty('--mx', e.clientX + 'px')
        e.currentTarget.style.setProperty('--my', e.clientY + 'px')
      }}
    >
      <div className="welcomeTools">
        <button
          className="pause"
          onClick={flip}
          aria-label={moving ? 'Pausar animaciones' : 'Activar animaciones'}
          title={moving ? 'Pausar animaciones' : 'Activar animaciones'}
        >
          {moving ? <Pause /> : <Play />}
        </button>
        <SoundControls />
      </div>
      <main className="portalScene">
        <div className="pine-backdrop" aria-hidden />
        <div className="vignette-overlay" aria-hidden />
        <div className="aura" aria-hidden />
        <div className="snowfall-layer" aria-hidden>
          {flakes.map((style, i) => (
            <span key={i} style={style} className="snow-flake">
              {'❄❅•✦'[i % 4]}
            </span>
          ))}
        </div>
        <div className="giant-hoho" aria-hidden="true">
          <span>HO</span>
          <span>HO</span>
          <span>HO</span>
        </div>

        <div className="main-grid">
          <section className="left-editorial" ref={front}>
            <div className="kicker-line">
              <span className="dash"></span>
              <span className="kicker">UNA NAVIDAD EXTRAORDINARIA</span>
              <span className="dash"></span>
            </div>

            <h1 className="hero-script-title" aria-label="Santa en la nube">
              <span className="line-top">
                Santa <span className="en-la">en la</span>
              </span>
              <span className="line-bottom">
                Nube <i className="star-ornament">✧</i>
              </span>
            </h1>

            <div className="sub-copy-block">
              <div className="mini-stars" aria-hidden="true">
                <span>✦</span>
                <span className="gold-bar"></span>
                <span>✦</span>
              </div>

              <h2 className="sub-script">
                La magia comienza
                <br />
                al entrar al taller.
              </h2>

              <p className="official-desc">El portal oficial de los ayudantes de Papá Noel.</p>

              <button type="button" className="discover-link" onClick={() => turn(true)}>
                Descubre tu acceso
              </button>
            </div>
          </section>

          <section className="right-badge-zone" aria-label="Credencial de elfo">
            <div className="badge-stage" ref={stage}>
              <Badge playing={moving && !fixed && !back} back={back} toggle={() => turn(!back)}>
                <div className="badge__face card-face card-front" inert={back}>
                  <div className="slot-cutout" aria-hidden="true"></div>

                  <div className="card-paper-inner front-layout">
                    <div className="elf-hang-area">
                      <div className="elf-sway">
                        <img
                          src="/portal/assets/elf-hanging.png"
                          alt="Elfo Ayudante Oficial"
                          className="elf-cutout-photo"
                          draggable={false}
                        />
                      </div>
                    </div>

                    <div className="role-heading">
                      <span className="role-tag">AYUDANTE OFICIAL</span>
                      <h3 className="role-script">Elfo</h3>
                    </div>

                    <div className="meta-block">
                      <div className="meta-col">
                        <span className="meta-label">DEPARTAMENTO</span>
                        <strong>MAGIA &amp; REGALOS</strong>
                      </div>
                      <div className="meta-col">
                        <span className="meta-label">NIVEL</span>
                        <span className="stars">★★★</span>
                      </div>
                    </div>

                    <div className="barcode" aria-hidden="true"></div>

                    <button
                      type="button"
                      className="flip-btn"
                      onClick={() => turn(true)}
                      aria-label="Toca para ingresar"
                    >
                      TOCA PARA INGRESAR
                    </button>
                  </div>
                </div>

                <div className="badge__face card-face card-back" inert={!back}>
                  <div className="slot-cutout" aria-hidden="true"></div>

                  <div className="card-paper-inner back-portal">
                    <div className="portal-star" aria-hidden="true">
                      ✦
                    </div>
                    <span className="portal-kicker">PORTAL DE ACCESO</span>

                    <h3 className="portal-title">
                      <span className="welcome-word">Bienvenido,</span>
                      <span className="elf-word">elfo.</span>
                    </h3>

                    <p className="portal-script" role={error ? 'alert' : 'status'}>
                      {signedIn
                        ? 'Tu sesión sigue activa'
                        : error ||
                          (help
                            ? auth
                              ? 'Pide al equipo que restablezca tu clave.'
                              : 'Puedes entrar sin completar los campos.'
                            : auth
                              ? 'Ingresa tus credenciales mágicas'
                              : 'Acceso local · no necesitas clave')}
                    </p>
                    <form className="portal-form" onSubmit={submit} onInput={() => warn('')}>
                      <div className="input-group">
                        <label htmlFor="elfName">NOMBRE DE ELFO</label>
                        <div className="input-field">
                          <UserRound className="icon" />
                          <input
                            name="username"
                            id="elfName"
                            maxLength={80}
                            required={auth}
                            readOnly={signedIn}
                            defaultValue={
                              signedIn
                                ? sessionStorage.getItem('elfAlias') || 'Ayudante'
                                : localStorage.elfName || ''
                            }
                            placeholder="Ej. Copito Veloz"
                            autoComplete={auth ? 'username' : 'off'}
                          />
                        </div>
                      </div>
                      {!signedIn && (
                        <>
                          <div className="input-group">
                            <label htmlFor="elfPass">CONTRASEÑA SECRETA</label>
                            <div className="input-field">
                              <Lock className="icon" />
                              <input
                                type={reveal ? 'text' : 'password'}
                                name={auth ? 'password' : undefined}
                                id="elfPass"
                                placeholder="•••••••••"
                                required={auth}
                                autoComplete={auth ? 'current-password' : 'off'}
                              />
                              <button
                                type="button"
                                className="toggle-eye"
                                onClick={() => showPassword(!reveal)}
                                aria-label={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                              >
                                {reveal ? <EyeOff /> : <Eye />}
                              </button>
                            </div>
                          </div>
                          <div className="form-helpers">
                            <label className="remember">
                              <input
                                type="checkbox"
                                checked={remember}
                                onChange={(e) => save(e.target.checked)}
                              />{' '}
                              Recordarme
                            </label>
                            <button
                              className="forgot"
                              type="button"
                              onClick={() => {
                                warn('')
                                hint(!help)
                              }}
                            >
                              ¿Olvidaste la clave?
                            </button>
                          </div>
                        </>
                      )}
                      <button
                        className="enter-workshop-btn"
                        type="submit"
                        disabled={busy}
                        aria-label="Entrar al taller"
                      >
                        <span>{busy ? 'ABRIENDO TALLER…' : 'ENTRAR AL TALLER'}</span>
                        <span className="spark" aria-hidden>
                          ✦
                        </span>
                      </button>
                    </form>
                    <button className="flip-btn muted" onClick={() => turn(false)}>
                      VER CREDENCIAL
                    </button>
                  </div>
                </div>
              </Badge>
            </div>
            {!back && moving && (
              <button className="swing-toggle-btn" aria-pressed={fixed} onClick={() => pin(!fixed)}>
                {fixed ? 'Activar balanceo' : 'Fijar credencial'}
                <span className="swing-arrow" aria-hidden>
                  ↗
                </span>
              </button>
            )}
          </section>
        </div>
        <footer className="bottom-footer">
          <img
            src="/portal/assets/logo-ucsg.png"
            alt="UCSG · Facultad de Ingeniería"
            className="ucsg-official-logo"
          />
          <span className="footer-divider" />
          <span className="megathlon-tag">MEGATHLON 2026 • E01</span>
        </footer>
      </main>
    </div>
  )
}
