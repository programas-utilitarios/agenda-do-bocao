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

/** Endereço do serviço de eventos (pasta worker/). Vazio = recurso desligado. */
export const EVENT_SERVICE_URL: string = (import.meta.env?.VITE_EVENT_SERVICE_URL as string | undefined) ?? ''

/** Texto → base64 "de URL" (sem +, / e =), aceitando acentos. */
export function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Link que, aberto no iPhone, mostra direto "Adicionar ao Calendário" com os lembretes. */
export function calendarLink(a: Appointment, service = EVENT_SERVICE_URL): string | null {
  if (!service) return null
  return `${service.replace(/\/$/, '')}/?c=${toBase64Url(toEventICS(a))}`
}

/**
 * Manda o agendamento (com os lembretes como alarmes) para o calendário do aparelho.
 * - iPhone (com o serviço ligado): abre o link do serviço numa janela por cima do app;
 *   o iPhone mostra "Adicionar ao Calendário" direto, sem passar por arquivo.
 *   Como é outro endereço, abre por cima com botão "OK" e o app não sai da tela.
 * - Demais casos: menu de compartilhar com o arquivo .ics (celular) ou download (computador).
 */
export async function addToPhoneCalendar(a: Appointment, platform = detectPlatform()): Promise<CalendarResult> {
  const link = platform === 'ios' ? calendarLink(a) : null
  if (link) {
    const el = document.createElement('a')
    el.href = link
    el.target = '_blank'
    el.rel = 'noopener noreferrer'
    document.body.appendChild(el)
    el.click()
    el.remove()
    return 'opened'
  }
  const ics = toEventICS(a)
  const name = `bocao-${a.date}-${a.startTime.replace(':', 'h')}.ics`
  return saveFile(name, ics, 'text/calendar')
}
