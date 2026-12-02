import type { Appointment } from './types'
import { sanitizeAppointment } from './merge'

export const BACKUP_APP = 'agenda-do-bocao'
export const BACKUP_VERSION = 1

export interface Backup {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  appointments: Appointment[]
}

export function toBackupJSON(list: Appointment[]): string {
  const b: Backup = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    appointments: list,
  }
  return JSON.stringify(b, null, 2)
}

/** Lê um backup. Aceita também uma lista pura de agendamentos. Lança erro amigável se inválido. */
export function parseBackupJSON(text: string): { appointments: Appointment[]; invalid: number } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Esse arquivo não parece ser um backup da agenda.')
  }
  const raw = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as Backup).appointments)
      ? (data as Backup).appointments
      : null
  if (!raw) throw new Error('Esse arquivo não parece ser um backup da agenda.')
  const appointments: Appointment[] = []
  let invalid = 0
  for (const r of raw) {
    const a = sanitizeAppointment(r)
    if (a) appointments.push(a)
    else invalid++
  }
  return { appointments, invalid }
}
