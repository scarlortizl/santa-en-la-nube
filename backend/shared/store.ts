export type Table = 'live' | 'trusted' | 'log' | 'outbox'
export type Key = [Table, string]
// undefined verifica el valor, null lo borra, una cadena lo reemplaza.
export type Change = [Table, string, string | null, (string | null)?]
export interface Store {
  read(keys: Key[]): Promise<(string | null)[]>
  list(table: Table): Promise<Map<string, string>>
  commit(changes: Change[]): Promise<void>
}
export class Conflict extends Error {
  constructor(msg = 'La solicitud cambió. Vuelve a abrirla para usar la versión actual.') {
    super(msg)
  }
}
export class Invalid extends Error {}
