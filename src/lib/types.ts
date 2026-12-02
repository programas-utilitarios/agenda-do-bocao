export type Status = 'pendente' | 'confirmado' | 'concluido' | 'cancelado'

export type ArtType = 'arco' | 'escultura' | 'buque' | 'decoracao' | 'outro'

export interface Appointment {
  id: string
  clientName: string
  /** Data local "YYYY-MM-DD" (America/Sao_Paulo), nunca convertida para UTC */
  date: string
  /** Hora local "HH:mm" */
  startTime: string
  durationMin: number
  status: Status
  /** id de uma cor da paleta de balões */
  balloonColor: string
  location?: string
  phone?: string
  artType?: ArtType
  notes?: string
  createdAt: string
  updatedAt: string
}

export const STATUS_LABEL: Record<Status, string> = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export const STATUSES: Status[] = ['pendente', 'confirmado', 'concluido', 'cancelado']

export const ART_LABEL: Record<ArtType, string> = {
  arco: 'Arco',
  escultura: 'Escultura',
  buque: 'Buquê',
  decoracao: 'Decoração de festa',
  outro: 'Outro',
}

export const ART_TYPES: ArtType[] = ['arco', 'escultura', 'buque', 'decoracao', 'outro']
