import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, Snowflake } from 'lucide-react'
import { Snow, Faculty, Flourish } from './ui'
import { SoundControls } from './Music'
import { prepareSnow } from './SnowPassage'
import './welcome.css'
export function Welcome({ enter, moving, flip }: { enter: () => void; moving: boolean; flip: () => void }) {
  const media = useRef<HTMLVideoElement>(null)
  const [failed, error] = useState(false)
  useEffect(() => {
    if (moving) prepareSnow()
    if (moving) void media.current?.play().catch(() => error(true))
    else media.current?.pause()
  }, [moving])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') enter()
    }
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('keydown', escape)
    }
  }, [enter])
  return (
    <section
      className={'welcome ' + (moving ? 'animated' : 'still')}
      onPointerMove={(e) => {
        e.currentTarget.style.setProperty('--mx', e.clientX + 'px')
        e.currentTarget.style.setProperty('--my', e.clientY + 'px')
      }}
    >
      <div className="panorama">
        <video
          ref={media}
          poster="/noche.webp"
          src="/entrada.mp4"
          playsInline
          muted
          loop
          autoPlay={moving}
          onError={() => error(true)}
          aria-hidden
        />
        {failed && <Snow active={moving} />}
      </div>
      <div aria-hidden className="aura" />
      <div className="welcomeTools">
        <button
          className="pause"
          onClick={flip}
          title={moving ? 'Pausar animaciones' : 'Activar animaciones'}
          aria-label={moving ? 'Pausar animaciones' : 'Activar animaciones'}
        >
          {moving ? <Pause /> : <Play />}
        </button>
        <SoundControls />
      </div>
      <div className="welcomeCopy">
        <div className="pole">
          <span />
          <Snowflake size={19} /> POLO NORTE <Snowflake size={19} />
          <span />
        </div>
        <h1 aria-label="Santa en la nube">
          <span>Santa en</span> <i>la nube</i>
          <Flourish />
        </h1>
        <button className="enterButton" onClick={enter}>
          Entrar al taller <ArrowRight size={21} />
        </button>
      </div>
      <Faculty />
      <div className="welcomeCredit">
        MEGATHLON 2026 <span>✦</span> E01
      </div>
    </section>
  )
}
