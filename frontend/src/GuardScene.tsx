import { useEffect, useRef, useState } from 'react'
import { IconArt } from './ui'

export type GuardState = 'scan' | 'alert' | 'safe' | 'watch'

// Una sola escena por montaje. El estado procede de la respuesta de Guardian.
export function GuardScene({ state, moving }: { state: GuardState; moving: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const current = useRef({ state, moving })
  const [ready, setReady] = useState(false)
  const render = useRef<() => void>(() => {})
  useEffect(() => {
    current.current = { state, moving }
    render.current()
  }, [moving, state])
  useEffect(() => {
    let active = true,
      dispose: (() => void) | undefined
    import('./guardModel')
      .then(({ guardModel }) => {
        if (!active) return
        const scene = guardModel(ref.current!, () => current.current)
        render.current = scene.wake
        dispose = scene.dispose
        setReady(true)
      })
      .catch(() => {
        if (active) setReady(false)
      })
    return () => {
      active = false
      dispose?.()
    }
  }, [])
  return (
    <div className="guardScene" data-state={state} aria-hidden="true">
      <canvas ref={ref} />
      {!ready && <IconArt index={3} />}
    </div>
  )
}
