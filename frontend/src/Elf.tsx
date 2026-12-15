/* Elfos del taller: imágenes decorativas (alt vacío) en /public/elfos.
   'peek' se asoma desde un borde; 'secret' es el elfo que guarda el secreto (Guardian, carga, héroe). */
type Pose = 'peek' | 'secret'

const src = { peek: '/elfos/elfo-asoma.webp', secret: '/elfos/elfo-secreto.webp' }
const size = { peek: [190, 615], secret: [395, 761] }

export function Elf({ pose = 'secret', className = '' }: { pose?: Pose; className?: string }) {
  const [w, h] = size[pose]
  return (
    <img
      className={'elf ' + pose + ' ' + className}
      src={src[pose]}
      alt=""
      aria-hidden
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  )
}
