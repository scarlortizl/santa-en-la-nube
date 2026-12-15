import { useState, useMemo, useEffect } from 'react'
import type { Drop } from './routes'
import { aerialTiles, postcard } from './views'
import './backdrop.css'

export function Backdrop({
  city,
  point,
  onStatus,
}: {
  city: string
  point: Drop
  onStatus?: (status: 'waiting' | 'ready' | 'error') => void
}) {
  const photo = postcard(city, point.name)
  const [air, setAir] = useState(!photo)
  const [zoom, setZoom] = useState(18)
  const [status, setStatus] = useState<'waiting' | 'ready' | 'error'>('waiting')
  const ready = status === 'ready'
  useEffect(() => {
    onStatus?.(status)
  }, [status, onStatus])
  const tiles = useMemo(() => aerialTiles(point, zoom), [point, zoom])
  useEffect(() => {
    let gone = false
    let count = 0
    const deadline = window.setTimeout(() => {
      if (!gone && count < urls.length) {
        gone = true
        setStatus('error')
      }
    }, 5300)
    const urls = air ? tiles.map((t) => t.src) : ['/paradas/' + photo.id + '.webp']
    const imgs = urls.map((url) => {
      const image = new Image()
      image.referrerPolicy = 'no-referrer'
      image.onload = () => {
        if (gone) return
        if (++count === urls.length) setStatus('ready')
      }
      image.onerror = () => {
        if (gone) return
        gone = true
        if (!air) setAir(true)
        else if (zoom > 17) setZoom(17)
        else setStatus('error')
      }
      image.src = url
      return image
    })
    return () => {
      gone = true
      window.clearTimeout(deadline)
      imgs.forEach((im) => {
        im.onload = im.onerror = null
      })
    }
  }, [photo, air, tiles, zoom])
  const credit = 'Esri, Vantor, Earthstar Geographics, GIS User Community'
  return (
    <>
      <div
        className={'placeView' + (ready ? ' visible' : '')}
        aria-hidden="true"
        data-view={air ? 'aerial' : 'photo'}
        data-status={status}
      >
        {ready &&
          (air ? (
            <div className="airFrame">
              {tiles.map((t) => (
                <img
                  alt=""
                  key={t.src}
                  referrerPolicy="no-referrer"
                  src={t.src}
                  style={{ left: 50 + (t.x * 100) / 3 + '%', top: 50 + (t.y * 100) / 3 + '%' }}
                />
              ))}
            </div>
          ) : (
            <img className="streetView" alt="" src={'/paradas/' + photo.id + '.webp'} />
          ))}
      </div>
      <div className="viewCredit">
        {ready ? (
          air ? (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9"
            >
              Vista aérea · {credit} ↗
            </a>
          ) : (
            <>
              <a
                target="_blank"
                rel="noopener noreferrer"
                title={photo.title}
                href={'https://commons.wikimedia.org/?curid=' + photo.id}
              >
                Foto · {photo.author} ↗
              </a>
              {photo.href ? (
                <a target="_blank" rel="noopener noreferrer" href={photo.href}>
                  {photo.license}
                </a>
              ) : (
                <span>{photo.license}</span>
              )}
            </>
          )
        ) : (
          <span>
            {status === 'error' ? 'Imagen no disponible · Recreación' : 'Cargando vista del lugar…'}
          </span>
        )}
      </div>
    </>
  )
}
