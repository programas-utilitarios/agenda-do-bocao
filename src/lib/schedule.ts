import type { Appointment } from './types'
import { MIN_PER_DAY, addDays, dayNumber, minToTime, timeToMin } from './dates'

type Timed = Pick<Appointment, 'date' | 'startTime' | 'durationMin'>

/** Início e fim em minutos absolutos (dias desde 1970 × 1440 + minuto do dia). */
export function absRange(a: Timed): [number, number] {
  const start = dayNumber(a.date) * MIN_PER_DAY + timeToMin(a.startTime)
  return [start, start + Math.max(0, a.durationMin)]
}

export function overlaps(a: Timed, b: Timed): boolean {
  const [as, ae] = absRange(a)
  const [bs, be] = absRange(b)
  return as < be && bs < ae
}

/** Agendamentos (não cancelados) que se sobrepõem ao candidato. */
export function findConflicts(
  candidate: Pick<Appointment, 'id' | 'date' | 'startTime' | 'durationMin' | 'status'>,
  all: Appointment[],
): Appointment[] {
  if (candidate.status === 'cancelado') return []
  return all.filter((o) => o.id !== candidate.id && o.status !== 'cancelado' && overlaps(candidate, o))
}

/** Fim do agendamento: hora e quantos dias depois da data de início. */
export function endInfo(a: Timed): { time: string; date: string; daysLater: number } {
  const end = timeToMin(a.startTime) + a.durationMin
  const daysLater = Math.floor(end / MIN_PER_DAY)
  return { time: minToTime(end), date: addDays(a.date, daysLater), daysLater }
}

export interface DayEntry {
  appt: Appointment
  /** começou num dia anterior e continua neste */
  continued: boolean
}

/**
 * Agendamentos que ocupam o dia: os que começam nele e os que vieram
 * de dias anteriores atravessando a meia-noite. Ordenados por horário
 * (os que continuam de ontem vêm primeiro, pois já estão acontecendo).
 */
export function entriesForDay(all: Appointment[], date: string): DayEntry[] {
  const dayStart = dayNumber(date) * MIN_PER_DAY
  const dayEnd = dayStart + MIN_PER_DAY
  const out: (DayEntry & { key: number })[] = []
  for (const appt of all) {
    const [s, e] = absRange(appt)
    if (s >= dayStart && s < dayEnd) out.push({ appt, continued: false, key: s - dayStart })
    else if (s < dayStart && e > dayStart) out.push({ appt, continued: true, key: s - dayStart })
  }
  out.sort(
    (x, y) =>
      x.key - y.key ||
      x.appt.durationMin - y.appt.durationMin ||
      x.appt.clientName.localeCompare(y.appt.clientName, 'pt-BR'),
  )
  return out.map(({ appt, continued }) => ({ appt, continued }))
}

/**
 * O "próximo" do dia: o primeiro ainda ativo (em andamento ou futuro),
 * ignorando concluídos e cancelados. Só existe para hoje.
 */
export function nextEntryId(entries: DayEntry[], date: string, nowDate: string, nowMin: number): string | null {
  if (date !== nowDate) return null
  const now = dayNumber(nowDate) * MIN_PER_DAY + nowMin
  for (const { appt } of entries) {
    if (appt.status === 'concluido' || appt.status === 'cancelado') continue
    const [, e] = absRange(appt)
    if (e > now) return appt.id
  }
  return null
}

/** Normaliza texto para busca: minúsculas e sem acentos. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function searchByName(all: Appointment[], query: string): Appointment[] {
  const q = normalize(query)
  if (!q) return []
  return all
    .filter((a) => normalize(a.clientName).includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || a.startTime.localeCompare(b.startTime))
}
