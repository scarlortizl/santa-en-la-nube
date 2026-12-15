import { useId } from 'react'

/* Elfos del taller: ilustraciones propias en SVG.
   pose: 'wave' (saluda), 'guard' (vigila con escudo), 'peek' (se asoma por un borde). */
type Pose = 'wave' | 'guard' | 'peek'
type Tone = 'red' | 'green'

const suits = {
  red: { main: '#c8202f', shade: '#931626' },
  green: { main: '#1f7a55', shade: '#145a3e' },
}

function Head({ tone, hair, g }: { tone: Tone; hair: string; g: string }) {
  const s = suits[tone]
  return (
    <g>
      {/* Gorro puntiagudo */}
      <path d="M30 62 C36 30 62 8 98 6 C84 22 84 42 90 62 Z" fill={`url(#${g}hat)`} />
      <path d="M78 14 C84 24 84 44 90 62 L82 62 C78 44 76 28 78 14 Z" fill={s.shade} opacity=".45" />
      <circle cx="98" cy="7" r="7" fill="#fbf6ee" />
      {/* Orejas puntiagudas */}
      <path d="M36 80 L20 66 L36 96 Z" fill="#f2c6a4" />
      <path d="M84 80 L100 66 L84 96 Z" fill="#f2c6a4" />
      {/* Cara */}
      <ellipse cx="60" cy="86" rx="26" ry="24" fill="#f6d5b8" />
      {/* Flequillo */}
      <path d="M35 70 Q47 82 60 74 Q73 82 85 70 L85 66 L35 66 Z" fill={hair} />
      {/* Borde blanco del gorro */}
      <rect x="26" y="56" width="68" height="14" rx="7" fill="#fbf6ee" />
      <rect x="26" y="64" width="68" height="6" rx="3" fill="#e4ddd0" opacity=".7" />
      {/* Ojos */}
      <circle cx="50" cy="86" r="4.6" fill="#2f6fb0" />
      <circle cx="70" cy="86" r="4.6" fill="#2f6fb0" />
      <circle cx="50" cy="86.5" r="2.5" fill="#16192b" />
      <circle cx="70" cy="86.5" r="2.5" fill="#16192b" />
      <circle cx="51.4" cy="84.6" r="1.3" fill="#fff" />
      <circle cx="71.4" cy="84.6" r="1.3" fill="#fff" />
      {/* Mejillas, nariz y sonrisa */}
      <circle cx="42" cy="95" r="5" fill="#ef8f8f" opacity=".55" />
      <circle cx="78" cy="95" r="5" fill="#ef8f8f" opacity=".55" />
      <circle cx="60" cy="92" r="2.8" fill="#eaa98c" />
      <path d="M52 98 Q60 105 68 98" stroke="#8a3b2b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Mitten({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="8" fill="#fbf6ee" />
      <path d={`M${x - 5} ${y - 2} q5 -5 10 0`} stroke="#d9d1c3" strokeWidth="1.6" fill="none" />
    </g>
  )
}

export function Elf({
  pose = 'wave',
  tone = 'red',
  hair = '#6b3f2a',
  className = '',
  label,
}: {
  pose?: Pose
  tone?: Tone
  hair?: string
  className?: string
  label?: string
}) {
  const g = useId().replace(/:/g, '')
  const s = suits[tone]
  const defs = (
    <defs>
      <linearGradient id={g + 'hat'} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={s.main} />
        <stop offset="1" stopColor={s.shade} />
      </linearGradient>
      <linearGradient id={g + 'suit'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={s.main} />
        <stop offset="1" stopColor={s.shade} />
      </linearGradient>
    </defs>
  )
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  if (pose === 'peek')
    return (
      <svg className={'elf peek ' + className} viewBox="0 0 120 124" {...a11y}>
        {defs}
        <Head tone={tone} hair={hair} g={g} />
        <Mitten x={34} y={114} />
        <Mitten x={86} y={114} />
      </svg>
    )

  return (
    <svg className={'elf ' + pose + ' ' + className} viewBox="0 0 120 204" {...a11y}>
      {defs}
      {/* Piernas y zapatos */}
      <rect x="44" y="172" width="12" height="20" rx="4" fill={s.shade} />
      <rect x="64" y="172" width="12" height="20" rx="4" fill={s.shade} />
      <path d="M36 196 Q36 188 50 189 L56 196 Z M30 192 q2 6 8 4" fill="#3b2318" />
      <path d="M84 196 Q84 188 70 189 L64 196 Z M90 192 q-2 6 -8 4" fill="#3b2318" />
      {/* Traje */}
      <path d="M38 110 Q30 150 36 178 L84 178 Q90 150 82 110 Z" fill={`url(#${g}suit)`} />
      <rect x="36" y="150" width="48" height="8" fill="#2b1a12" />
      <rect x="55" y="149" width="10" height="10" rx="2" fill="none" stroke="#f2d586" strokeWidth="2.4" />
      <circle cx="60" cy="128" r="2.6" fill="#f2d586" />
      <circle cx="60" cy="139" r="2.6" fill="#f2d586" />
      {/* Brazos */}
      {pose === 'wave' ? (
        <>
          <path d="M40 116 Q28 132 26 150" stroke={s.main} strokeWidth="11" fill="none" strokeLinecap="round" />
          <Mitten x={26} y={154} />
          <g className="waveArm">
            <path d="M80 116 Q94 106 100 90" stroke={s.main} strokeWidth="11" fill="none" strokeLinecap="round" />
            <Mitten x={101} y={86} />
          </g>
        </>
      ) : (
        <>
          <path d="M40 116 Q32 132 40 144" stroke={s.main} strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d="M80 116 Q88 132 80 144" stroke={s.main} strokeWidth="11" fill="none" strokeLinecap="round" />
          {/* Escudo de Guardian */}
          <path d="M60 118 L80 125 Q80 156 60 166 Q40 156 40 125 Z" fill="#f2d586" stroke="#7d5d19" strokeWidth="2" />
          <path d="M50 141 L57 148 L71 133" stroke="#1f7a55" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Mitten x={40} y={146} />
          <Mitten x={80} y={146} />
        </>
      )}
      {/* Cuello blanco en picos */}
      <path d="M32 106 L88 106 L88 110 L82 122 L74 112 L67 124 L60 112 L53 124 L46 112 L38 122 L32 110 Z" fill="#fbf6ee" />
      <Head tone={tone} hair={hair} g={g} />
    </svg>
  )
}
