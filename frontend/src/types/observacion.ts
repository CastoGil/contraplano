
export type Punto = {
  x: number
  y: number
}

export const estados = {
  ABIERTA: 'Abierta',
  EN_CURSO: 'En curso',
  RESUELTA: 'Resuelta',
} as const

export const prioridades = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
} as const

export type Estado = keyof typeof estados
export type Prioridad = keyof typeof prioridades

export type Observacion = Punto & {
  autor: string | null
  estado: Estado
  prioridad: Prioridad
  responsable: string | null
  version: number
  id: number
  tieneFoto: boolean
  revision: string
  descripcion: string
}
