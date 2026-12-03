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
  /** Lembretes: minutos antes do início (ex.: 1440 = 1 dia antes, 0 = na hora) */
  reminders?: number[]
  createdAt: string
  updatedAt: string
}

/** Opções de lembrete oferecidas no formulário (minutos antes do início). */
export const REMINDER_OPTIONS: { min: number; label: string }[] = [
  { min: 1440, label: '1 dia antes' },
  { min: 180, label: '3 h antes' },
  { min: 120, label: '2 h antes' },
  { min: 60, label: '1 h antes' },
  { min: 30, label: '30 min antes' },
  { min: 0, label: 'Na hora' },
]

export const MAX_REMINDER_MIN = 7 * 1440

/** "1 dia antes", "2 h antes", "45 min antes", "Na hora"… */
export function reminderLabel(min: number): string {
  const opt = REMINDER_OPTIONS.find((o) => o.min === min)
  if (opt) return opt.label
  if (min % 1440 === 0) return `${min / 1440} dias antes`
  if (min % 60 === 0) return `${min / 60} h antes`
  if (min > 60) return `${Math.floor(min / 60)} h ${min % 60} min antes`
  return `${min} min antes`
}

/** Normaliza: números inteiros válidos, sem repetir, do mais cedo para o mais tarde. */
export function normalizeReminders(list: unknown): number[] {
  if (!Array.isArray(list)) return []
  const ok = list
    .map((v) => Math.round(Number(v)))
    .filter((v) => Number.isFinite(v) && v >= 0 && v <= MAX_REMINDER_MIN)
  return [...new Set(ok)].sort((a, b) => b - a)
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
