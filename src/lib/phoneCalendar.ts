import type { Appointment } from './types'
import { MIN_PER_DAY, TIME_ZONE, fromDayNumber, minToTime } from './dates'
import { absRange } from './schedule'
import { toEventICS } from './ics'
import { saveFile, type SaveResult } from './saveFile'

export type Platform = 'ios' | 'android' | 'other'

export function detectPlatform(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints ?? 0): Platform {
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'other'
}

function stamp(absMin: number): string {
  const date = fromDayNumber(Math.floor(absMin / MIN_PER_DAY)).replace(/-/g, '')
  return `${date}T${minToTime(absMin).replace(':', '')}00`
}

/**
 * Link "criar evento" do Google Agenda, já preenchido.
 * No Android abre o app Google Agenda. Os avisos seguem o padrão do Google Agenda
 * (ele não aceita lembretes personalizados por link).
 */
export function googleCalendarUrl(a: Appointment): string {
  const [s, e] = absRange(a)
  const details = [a.phone && `Telefone: ${a.phone}`, a.notes, 'Agenda do Bocão'].filter(Boolean).join('\n')
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: a.clientName,
    dates: `${stamp(s)}/${stamp(e)}`,
    ctz: TIME_ZONE,
    details,
  })
  if (a.location) q.set('location', a.location)
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}

export type CalendarResult = 'opened' | SaveResult

/**
 * Manda o agendamento (com os lembretes como alarmes) para o calendário do aparelho.
 * - iPhone: abre o arquivo .ics, e o próprio iPhone oferece "Adicionar ao Calendário".
 * - Android/computador: entrega o arquivo .ics (menu de compartilhar no celular,
 *   download no computador) para abrir no app de calendário.
 */
export async function addToPhoneCalendar(a: Appointment, platform = detectPlatform()): Promise<CalendarResult> {
  const ics = toEventICS(a)
  const name = `bocao-${a.date}-${a.startTime.replace(':', 'h')}.ics`
  if (platform === 'ios') {
    const link = document.createElement('a')
    link.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
    link.target = '_blank'
    link.rel = 'noopener'
    document.body.appendChild(link)
    link.click()
    link.remove()
    return 'opened'
  }
  return saveFile(name, ics, 'text/calendar')
}
