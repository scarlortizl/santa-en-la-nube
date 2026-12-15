import type { ReactNode } from 'react'
/* Banderas simplificadas en SVG (los emojis de bandera no se ven en Windows). */
const byName: Record<string, string> = {
  Argentina: 'AR',
  Bolivia: 'BO',
  Brasil: 'BR',
  Chile: 'CL',
  Colombia: 'CO',
  Ecuador: 'EC',
  Espana: 'ES',
  España: 'ES',
  Francia: 'FR',
  Mexico: 'MX',
  México: 'MX',
  Peru: 'PE',
  Perú: 'PE',
  Uruguay: 'UY',
  Venezuela: 'VE',
}
const h = (...c: string[]) =>
  c.map((f, i) => <rect key={i} y={(20 / c.length) * i} width="30" height={20 / c.length} fill={f} />)
const v = (...c: string[]) =>
  c.map((f, i) => <rect key={i} x={(30 / c.length) * i} width={30 / c.length} height="20" fill={f} />)
const art: Record<string, ReactNode> = {
  AR: (
    <>
      {h('#74acdf', '#fff', '#74acdf')}
      <circle cx="15" cy="10" r="2.2" fill="#f6b40e" />
    </>
  ),
  BO: h('#d52b1e', '#f9e300', '#007934'),
  BR: (
    <>
      <rect width="30" height="20" fill="#009c3b" />
      <path d="M15 2.5 27 10 15 17.5 3 10Z" fill="#ffdf00" />
      <circle cx="15" cy="10" r="4" fill="#002776" />
    </>
  ),
  CL: (
    <>
      {h('#fff', '#d52b1e')}
      <rect width="10" height="10" fill="#0039a6" />
      <path d="m5 2.6 1.1 3.3h3.4l-2.8 2 1.1 3.3L5 9.2l-2.8 2 1.1-3.3-2.8-2h3.4Z" fill="#fff" transform="scale(.8) translate(1.3 .6)" />
    </>
  ),
  CO: (
    <>
      <rect width="30" height="10" fill="#fcd116" />
      <rect y="10" width="30" height="5" fill="#003893" />
      <rect y="15" width="30" height="5" fill="#ce1126" />
    </>
  ),
  EC: (
    <>
      <rect width="30" height="10" fill="#ffd100" />
      <rect y="10" width="30" height="5" fill="#034ea2" />
      <rect y="15" width="30" height="5" fill="#ed1c24" />
      <ellipse cx="15" cy="10" rx="2.4" ry="3" fill="#7a5a2a" opacity=".85" />
    </>
  ),
  ES: (
    <>
      <rect width="30" height="20" fill="#aa151b" />
      <rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
  FR: v('#0055a4', '#fff', '#ef4135'),
  MX: (
    <>
      {v('#006847', '#fff', '#ce1126')}
      <circle cx="15" cy="10" r="2.3" fill="#8c6a2f" />
    </>
  ),
  PE: v('#d91023', '#fff', '#d91023'),
  UY: (
    <>
      {h('#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff')}
      <rect width="11" height="11.1" fill="#fff" />
      <circle cx="5.5" cy="5.5" r="2.8" fill="#fcd116" />
    </>
  ),
  VE: (
    <>
      {h('#ffcc00', '#00247d', '#cf142b')}
      <path d="M9 11.5a7 7 0 0 1 12 0" fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="0.8 1.3" />
    </>
  ),
}
export const iso = (name: string) => byName[name] ?? ''
export function Flag({ name, code }: { name?: string; code?: string }) {
  const c = (code || byName[name ?? ''] || '').toUpperCase()
  if (!art[c]) return null
  return (
    <svg className="flagIcon" viewBox="0 0 30 20" width="21" height="14" aria-hidden focusable="false">
      {art[c]}
    </svg>
  )
}
