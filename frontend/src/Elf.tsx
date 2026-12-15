/* Elfos del taller: imágenes decorativas (alt vacío) en /public/elfos, con bordes suavizados.
   peek: se asoma desde un borde · secret: guarda el secreto · hang: cuelga de cabeza
   wave: saluda · pair: los dos juntos. */
export type Pose = 'peek' | 'secret' | 'hang' | 'wave' | 'pair'

const files: Record<Pose, [string, number, number]> = {
  peek: ['elfo-asoma', 260, 660],
  secret: ['elfo-secreto', 420, 810],
  hang: ['elfo-colgado', 300, 510],
  wave: ['elfo-saluda', 300, 972],
  pair: ['elfos-pareja', 560, 946],
}

export function Elf({ pose = 'secret', className = '' }: { pose?: Pose; className?: string }) {
  const [name, w, h] = files[pose]
  return (
    <img
      className={'elf ' + pose + ' ' + className}
      src={`/elfos/${name}.webp`}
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
