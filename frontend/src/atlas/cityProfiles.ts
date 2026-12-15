// Dirección de arte para las maquetas. Las ubicaciones de las paradas provienen de stops.json.
type Terrain = 'bahía' | 'sierra' | 'valle' | 'río' | 'plaza'
type Landmark =
  | 'faro'
  | 'malecón'
  | 'muelle'
  | 'agujas'
  | 'catedral'
  | 'cúpulas'
  | 'volcán'
  | 'obelisco'
  | 'puente'
  | 'torres'
  | 'hierro'
  | 'arco'
  | 'cerro'
  | 'campanario'
  | 'viaducto'
  | 'puerto'
type CityArt = [Terrain, Landmark, number, number]
export const cityArt: Record<string, CityArt> = {
  Guayaquil: ['río', 'malecón', 0x36bdb4, 0xffbc63],
  Quito: ['sierra', 'agujas', 0xf2d593, 0x913748],
  Cuenca: ['valle', 'cúpulas', 0xffc7a6, 0x1f77ab],
  Manta: ['bahía', 'muelle', 0x92e7ef, 0x19659a],
  Arequipa: ['sierra', 'volcán', 0xf6e6ce, 0xbc5330],
  Barcelona: ['bahía', 'agujas', 0xe78e5f, 0x864951],
  Barquisimeto: ['valle', 'obelisco', 0xdb906a, 0x264668],
  Barranquilla: ['río', 'puente', 0xf8c338, 0x087f89],
  Bogotá: ['sierra', 'cerro', 0xc36743, 0x764537],
  Brasília: ['plaza', 'torres', 0xe0ecdc, 0x106676],
  'Buenos Aires': ['plaza', 'obelisco', 0xeab791, 0x816244],
  Cali: ['valle', 'cerro', 0xedad40, 0x873632],
  Caracas: ['valle', 'torres', 0xedad78, 0x256084],
  'Ciudad de México': ['plaza', 'catedral', 0xcd6755, 0x875037],
  Cochabamba: ['valle', 'campanario', 0xee9866, 0x9e3530],
  Concepción: ['río', 'viaducto', 0xa6d7c3, 0x355969],
  Cusco: ['sierra', 'catedral', 0xb56f59, 0x7d3631],
  Córdoba: ['valle', 'cúpulas', 0xd0a079, 0x87352e],
  Guadalajara: ['plaza', 'agujas', 0xf9c557, 0xb94927],
  'La Paz': ['sierra', 'viaducto', 0xc17847, 0x285389],
  Lima: ['bahía', 'catedral', 0xf4b43d, 0x6b3228],
  Lyon: ['río', 'campanario', 0xf2a377, 0xac5134],
  Madrid: ['plaza', 'arco', 0xd68b60, 0x853240],
  Maracaibo: ['río', 'puente', 0xe9b354, 0x295ca4],
  Marsella: ['bahía', 'puerto', 0xf1c7a3, 0x974129],
  Medellín: ['valle', 'viaducto', 0xe57353, 0x844433],
  Mendoza: ['sierra', 'arco', 0xee9c47, 0x923824],
  Monterrey: ['sierra', 'torres', 0xd38a74, 0x306080],
  Montevideo: ['río', 'campanario', 0xf8c8a2, 0x624c4e],
  París: ['río', 'hierro', 0xf2dec1, 0x294559],
  Puebla: ['plaza', 'cúpulas', 0xde6f69, 0x1c6985],
  'Punta del Este': ['bahía', 'faro', 0xf9e2c2, 0x526150],
  'Rio de Janeiro': ['bahía', 'cerro', 0xe6c478, 0x397267],
  Rosario: ['río', 'obelisco', 0xe4bc88, 0x674d44],
  Salto: ['río', 'arco', 0xebb358, 0x982f3c],
  Salvador: ['bahía', 'campanario', 0x70dcca, 0xd4584c],
  'Santa Cruz': ['plaza', 'campanario', 0xa6533e, 0x722d25],
  Santiago: ['sierra', 'torres', 0xedb671, 0x435288],
  Sevilla: ['plaza', 'campanario', 0xe1a750, 0x992d23],
  'São Paulo': ['valle', 'puente', 0x6fbebf, 0x34626b],
  Toulouse: ['río', 'cúpulas', 0xdb7a63, 0x96402d],
  Trujillo: ['plaza', 'catedral', 0xf59626, 0xc63744],
  Valencia: ['valle', 'catedral', 0xb0d5aa, 0xc44d2f],
  Valparaíso: ['bahía', 'puerto', 0x439db6, 0x833a4e],
}
export function setting(city: string, place: string) {
  const [terrain, landmark, wall, trim] = cityArt[city] ?? ['plaza', 'campanario', 0xe1af89, 0x74422f]
  const hash = (s: string) => Array.from(s).reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 137)
  const seed = hash(city),
    variant = hash(place)
  const water = terrain === 'bahía' || terrain === 'río'
  const tropical =
    landmark === 'malecón' ||
    landmark === 'muelle' ||
    ['Barranquilla', 'Salvador', 'Maracaibo', 'Rio de Janeiro', 'Santa Cruz', 'Cali', 'Caracas'].includes(
      city,
    )
  return { place, terrain, landmark, wall, trim, seed, variant, water, tropical }
}
