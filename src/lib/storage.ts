import type { Appointment } from './types'
import { sanitizeAppointment } from './merge'

const KEY = 'agenda-do-bocao:v1'

export function loadAppointments(): Appointment[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.map(sanitizeAppointment).filter((a): a is Appointment => a !== null)
  } catch {
    return []
  }
}

export function saveAppointments(list: Appointment[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export function requestPersistentStorage(): void {
  navigator.storage?.persist?.().catch(() => {})
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

const REMINDERS_KEY = 'agenda-do-bocao:lembretes-padrao'
const DEFAULT_REMINDERS = [1440, 120] // 1 dia antes e 2 h antes

/** Lembretes sugeridos para novos agendamentos (os últimos escolhidos). */
export function loadDefaultReminders(): number[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY)
    if (raw === null) return DEFAULT_REMINDERS
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list.filter((n) => Number.isFinite(n)) : DEFAULT_REMINDERS
  } catch {
    return DEFAULT_REMINDERS
  }
}

export function saveDefaultReminders(list: number[]): void {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(list))
  } catch {
    /* sem espaço: segue com o padrão */
  }
}
