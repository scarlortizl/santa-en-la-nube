import { z } from 'zod'
export const states = ['Pendiente', 'En preparacion', 'Listo para envio', 'Enviado', 'Entregado'] as const
const text = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\p{Cc}<>]+$/u)
export const gift = z
  .object({
    nombre: text,
    apellido: text,
    edad: z.number().int().min(0).max(18),
    pais: text,
    ciudad: text,
    regalo: text,
    cantidad: z.number().int().min(1).max(99),
    fecha_solicitud: z.iso.date(),
    estado_entrega: z.enum(states),
  })
  .strict()
export type Gift = z.infer<typeof gift>
export type Snapshot = { v: number; data: Gift | null; hash: string }
export type Ticket = { id: string; ref: Snapshot; live: Snapshot | null; problem: boolean }
export type Incident = {
  key: string
  id: string
  kind: 'Modificación' | 'Eliminación' | 'Referencia comprometida'
  source?: 'S3'
  detected: string
  expected: Snapshot
  actual: Snapshot | null
  observed: string | null
  closed?: string
  by?: string
  verified?: string
  reviewed?: string
  reviewer?: string
}
export type Board = {
  tickets: Ticket[]
  incidents: Incident[]
  source: string
  simulation: boolean
  actor: string
}
export type Action = z.infer<typeof action>
const id = z.string().regex(/^NAV-[0-9]{4,9}$/)
const v = z.number().int().positive()
export const action = z.discriminatedUnion('op', [
  z.object({ op: z.literal('create'), data: gift }),
  z.object({ op: z.literal('edit'), id, v, data: gift }),
  z.object({ op: z.literal('advance'), id, v }),
  z.object({ op: z.literal('remove'), id, v }),
  z.object({
    op: z.literal('simulate'),
    auto: z.boolean().optional(),
    targets: z
      .array(z.object({ id, v, kind: z.enum(['modify', 'delete']) }))
      .min(1)
      .max(2),
  }),
  z.object({ op: z.literal('review'), key: z.uuid() }),
  z.object({ op: z.literal('audit') }),
  z.object({ op: z.literal('restore'), id, key: z.uuid() }),
])
