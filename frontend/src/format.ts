const pretty: Record<string, string> = {
  Espana: 'España',
  Mexico: 'México',
  Peru: 'Perú',
  Muneca: 'Muñeca',
  'Balon de futbol': 'Balón de fútbol',
  'Muneca articulada': 'Muñeca articulada',
  Audifonos: 'Audífonos',
  'Camara instantanea': 'Cámara instantánea',
  'Bloques de construccion': 'Bloques de construcción',
}
export const show = (s: string) => pretty[s] || s
export const norm = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
export const num = (v: number) => v.toLocaleString('es-EC')
