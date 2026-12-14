import { useEffect } from 'react'
import { cloud, login } from './api'
import { prepareSnow } from './SnowPassage'

export function Welcome({ enter, moving }: { enter: () => void; moving: boolean; flip: () => void }) {
  useEffect(() => {
    if (moving) prepareSnow()
  }, [moving])

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.data?.type !== 'ENTER_WORKSHOP') return
      try {
        if (cloud) {
          await login(event.data.elfName || '', event.data.elfPass || '')
        } else if (event.data.elfName) {
          sessionStorage.setItem('elfName', event.data.elfName)
        }
        enter()
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Verifica tu usuario y contraseña.')
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') enter()
    }

    window.addEventListener('message', onMessage)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('keydown', onKey)
    }
  }, [enter])

  return (
    <iframe
      src="/portal/index.html"
      title="Santa en la Nube — Portal de Acceso"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        border: 'none',
        margin: 0,
        padding: 0,
        zIndex: 9999,
        display: 'block',
      }}
    />
  )
}
