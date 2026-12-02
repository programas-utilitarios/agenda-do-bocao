/**
 * Datas sempre como texto local "YYYY-MM-DD" e horas "HH:mm".
 * A aritmética usa Date.UTC só como calculadora de calendário (sem fuso).
 */
export const TIME_ZONE = 'America/Sao_Paulo'
export const MIN_PER_DAY = 1440

const DAY_MS = 86_400_000

export function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function isValidTime(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
}

/** Número de dias desde 1970-01-01 (dia do calendário, sem fuso). */
export function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS)
}

export function fromDayNumber(n: number): string {
  const dt = new Date(n * DAY_MS)
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

export function addDays(date: string, days: number): string {
  return fromDayNumber(dayNumber(date) + days)
}

/** 0 = domingo */
export function weekday(date: string): number {
  return (((dayNumber(date) + 4) % 7) + 7) % 7 // 1970-01-01 foi uma quinta-feira
}

/** Domingo que inicia a semana da data. */
export function startOfWeek(date: string): string {
  return addDays(date, -weekday(date))
}

export function weekDates(date: string): string[] {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export function minToTime(min: number): string {
  const m = ((min % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

/** Grade do mês: semanas começando no domingo, incluindo dias de fora do mês. */
export function monthGrid(year: number, month1: number): string[][] {
  const first = `${year}-${pad(month1)}-01`
  let cur = startOfWeek(first)
  const weeks: string[][] = []
  const inMonth = (d: string) => Number(d.slice(0, 4)) === year && Number(d.slice(5, 7)) === month1
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)))
    cur = addDays(cur, 7)
  } while (inMonth(cur))
  return weeks
}

export function addMonths(year: number, month1: number, delta: number): [number, number] {
  const idx = year * 12 + (month1 - 1) + delta
  return [Math.floor(idx / 12), (idx % 12) + 1]
}

/** Agora no fuso de São Paulo: { date, minutes }. */
export function nowInSaoPaulo(now: Date = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

export function todayISO(): string {
  return nowInSaoPaulo().date
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

export function weekdayName(date: string): string {
  return WEEKDAYS[weekday(date)]
}
export function weekdayShort(date: string): string {
  return WEEKDAYS_SHORT[weekday(date)]
}
export function monthName(month1: number): string {
  return MONTHS[month1 - 1]
}

/** "01/12" */
export function formatDDMM(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`
}

/** "Hoje", "Amanhã", "Ontem" ou "sexta, 05/12" */
export function friendlyDay(date: string, today: string): string {
  const diff = dayNumber(date) - dayNumber(today)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  if (diff === -1) return 'Ontem'
  return `${weekdayName(date)}, ${formatDDMM(date)}`
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} h`
  return `${h} h ${pad(m)}`
}

/** Horário sugerido: próximo bloco de 15 min a partir de agora (ou 09:00 em outros dias). */
export function defaultStart(date: string, today: string, nowMin: number): string {
  if (date !== today) return '09:00'
  const next = Math.ceil((nowMin + 1) / 15) * 15
  return next >= MIN_PER_DAY ? '23:45' : minToTime(next)
}
