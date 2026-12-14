import { useState, useEffect, useRef, createContext, useContext, useId } from 'react'
import { Volume2, VolumeX, Music2, BellRing, X } from 'lucide-react'
import { Soundtrack, type SoundSettings } from './sound'
import './sound.css'

const AudioSystem = createContext<Soundtrack | null>(null)
export function useSantaAudio() {
  return useContext(AudioSystem)!
}
export function useSound() {
  return useContext(AudioSystem)!.play
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [system] = useState(() => new Soundtrack())
  useEffect(() => {
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return
      const el = event.target.closest('button, tbody tr, select, input[type="checkbox"]')
      if (!el || el.matches(':disabled, [data-mix]')) return
      system.unlock()
      system.play('click')
    }
    // El sonido solo necesita saber que hubo una edición. Nunca lee el texto.
    function input(event: Event) {
      const field = event.target
      if (!(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      ))
        return
      if (field.type === 'range' || field.type === 'checkbox') return
      system.unlock()
      system.play(field instanceof HTMLSelectElement ? 'click' : 'type')
    }
    document.addEventListener('pointerdown', system.unlock, true)
    document.addEventListener('keydown', system.unlock, true)
    document.addEventListener('click', click, true)
    document.addEventListener('input', input, true)
    return () => {
      document.removeEventListener('pointerdown', system.unlock, true)
      document.removeEventListener('keydown', system.unlock, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('input', input, true)
      system.dispose()
    }
  }, [system])
  return <AudioSystem.Provider value={system}>{children}</AudioSystem.Provider>
}

export function SoundControls() {
  const system = useContext(AudioSystem)!
  const [settings, set] = useState(system.settings)
  const [visible, show] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const silent =
    settings.muted ||
    (!(settings.music && settings.musicLevel) && !(settings.effects && settings.effectsLevel))
  function update(patch: Partial<SoundSettings>, sample = false) {
    system.update(patch)
    set(system.settings)
    if (sample) system.play('click')
  }
  function close() {
    show(false)
    trigger.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!visible) return
    const outside = (event: Event) => {
      const el = event.target as Node
      if (!panel.current?.contains(el) && !trigger.current?.contains(el)) show(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      system.play('close')
      close()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [visible, system])
  return (
    <div className="mixer">
      <button
        ref={trigger}
        type="button"
        className="square music"
        aria-label="Ajustes de sonido"
        title="Ajustes de sonido"
        aria-expanded={visible}
        aria-controls={visible ? id : undefined}
        onClick={() => show(!visible)}
      >
        {silent ? <VolumeX size={19} /> : <Volume2 size={19} />}
      </button>
      {visible && (
        <div ref={panel} id={id} className="audioPanel" role="group" aria-label="Sonido del taller">
          <div className="row">
            <h2>Sonido del taller</h2>
            <button type="button" className="square" aria-label="Cerrar ajustes" onClick={close}>
              <X size={17} />
            </button>
          </div>
          {(['music', 'effects'] as const).map((channel) => {
            const title = channel === 'music' ? 'Música' : 'Efectos'
            const Icon = channel === 'music' ? Music2 : BellRing
            const level = channel === 'music' ? 'musicLevel' : 'effectsLevel'
            const active = settings[channel]
            const volume = settings[level]
            return (
              <div className="channel" key={channel}>
                <button
                  type="button"
                  className="row"
                  data-mix=""
                  aria-label={(active ? 'Silenciar ' : 'Activar ') + title.toLowerCase()}
                  aria-pressed={active}
                  onClick={() => update({ [channel]: !active, muted: false, [level]: volume || 50 }, true)}
                >
                  <Icon size={17} />
                  {title}
                  <i aria-hidden />
                </button>
                <label>
                  <input
                    type="range"
                    aria-label={'Volumen de ' + title.toLowerCase()}
                    min="0"
                    max="100"
                    value={volume}
                    onChange={(e) =>
                      update({ [level]: Number(e.target.value), [channel]: true, muted: false })
                    }
                    onPointerUp={() => {
                      if (channel === 'effects') system.play('open')
                    }}
                  />
                  <span>{volume}%</span>
                </label>
              </div>
            )
          })}
          <button
            type="button"
            className="btn fill"
            data-mix=""
            onClick={() =>
              update(
                settings.muted
                  ? { muted: false }
                  : silent
                    ? { effects: true, effectsLevel: settings.effectsLevel || 68 }
                    : { muted: true },
                true,
              )
            }
          >
            {silent ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {silent ? 'Activar sonido' : 'Silenciar todo'}
          </button>
        </div>
      )}
    </div>
  )
}
