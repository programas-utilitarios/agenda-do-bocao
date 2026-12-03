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

export type CalendarResult = SaveResult

/**
 * Manda o agendamento (com os lembretes como alarmes) para o calendário do aparelho,
 * SEM sair do app: no celular abre o menu de compartilhar com o arquivo .ics
 * (escolher o calendário, ou salvar em Arquivos e tocar no arquivo);
 * no computador baixa o arquivo.
 * (Antes, no iPhone, abria um link "data:" que tirava o app da tela e podia travá-lo.)
 */
export async function addToPhoneCalendar(a: Appointment): Promise<CalendarResult> {
  const ics = toEventICS(a)
  const name = `bocao-${a.date}-${a.startTime.replace(':', 'h')}.ics`
  return saveFile(name, ics, 'text/calendar')
}
