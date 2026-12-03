import type { Appointment, ArtType, Status } from './types'
import { ART_TYPES, STATUSES, normalizeReminders } from './types'
import { isValidDate, isValidTime } from './dates'
import { PALETTE, DEFAULT_COLOR } from './palette'

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined

/** Valida e normaliza um objeto vindo de fora (backup, .ics). Retorna null se inválido. */
export function sanitizeAppointment(raw: unknown): Appointment | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const id = str(r.id)
  const clientName = str(r.clientName)
  const date = str(r.date)
  const startTime = str(r.startTime)
  const durationMin = Number(r.durationMin)
  if (!id || !clientName || !date || !startTime) return null
  if (!isValidDate(date) || !isValidTime(startTime)) return null
  if (!Number.isFinite(durationMin) || durationMin < 0 || durationMin > 7 * 1440) return null

  const status: Status = STATUSES.includes(r.status as Status) ? (r.status as Status) : 'pendente'
  const balloonColor = PALETTE.some((c) => c.id === r.balloonColor) ? (r.balloonColor as string) : DEFAULT_COLOR
  const artType = ART_TYPES.includes(r.artType as ArtType) ? (r.artType as ArtType) : undefined
  const now = new Date().toISOString()

  const a: Appointment = {
    id,
    clientName,
    date,
    startTime,
    durationMin: Math.round(durationMin),
    status,
    balloonColor,
    createdAt: str(r.createdAt) ?? now,
    updatedAt: str(r.updatedAt) ?? now,
  }
  const location = str(r.location)
  const phone = str(r.phone)
  const notes = str(r.notes)
  if (location) a.location = location
  if (phone) a.phone = phone
  if (notes) a.notes = notes
  if (artType) a.artType = artType
  const reminders = normalizeReminders(r.reminders)
  if (reminders.length) a.reminders = reminders
  return a
}

export interface MergeResult {
  list: Appointment[]
  added: number
  updated: number
  unchanged: number
}

/**
 * Junta agendamentos importados aos existentes usando o ID como chave.
 * Nunca duplica: se o ID já existe, só substitui quando o importado é mais novo.
 */
export function mergeAppointments(existing: Appointment[], incoming: Appointment[]): MergeResult {
  const byId = new Map(existing.map((a) => [a.id, a]))
  let added = 0
  let updated = 0
  let unchanged = 0
  for (const inc of incoming) {
    const cur = byId.get(inc.id)
    if (!cur) {
      byId.set(inc.id, inc)
      added++
    } else if (inc.updatedAt > cur.updatedAt) {
      byId.set(inc.id, { ...inc, createdAt: cur.createdAt })
      updated++
    } else {
      unchanged++
    }
  }
  return { list: [...byId.values()], added, updated, unchanged }
}
