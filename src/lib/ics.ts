import type { Appointment, ArtType, Status } from './types'
import { ART_LABEL } from './types'
import { MIN_PER_DAY, TIME_ZONE, dayNumber, fromDayNumber, minToTime, nowInSaoPaulo, pad } from './dates'
import { absRange } from './schedule'
import { sanitizeAppointment } from './merge'

export const UID_DOMAIN = 'agenda-do-bocao'

// ---------- exportação ----------

function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

/** Dobra linhas em 75 octetos (UTF-8), como pede a RFC 5545. */
function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = enc.encode(ch).length
    const limit = parts.length === 0 ? 75 : 74 // continuação começa com espaço
    if (bytes + b > limit) {
      parts.push(cur)
      cur = ''
      bytes = 0
    }
    cur += ch
    bytes += b
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

function localStamp(absMin: number): string {
  const date = fromDayNumber(Math.floor(absMin / MIN_PER_DAY))
  const time = minToTime(absMin)
  return `${date.replace(/-/g, '')}T${time.replace(':', '')}00`
}

function utcStamp(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return utcStamp(new Date().toISOString())
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

const ICS_STATUS: Record<Status, string> = {
  pendente: 'TENTATIVE',
  confirmado: 'CONFIRMED',
  concluido: 'CONFIRMED',
  cancelado: 'CANCELLED',
}

export function toICS(list: Appointment[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Agenda do Bocao//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText('Agenda do Bocão')}`,
    `X-WR-TIMEZONE:${TIME_ZONE}`,
    'BEGIN:VTIMEZONE',
    `TZID:${TIME_ZONE}`,
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:-0300',
    'TZOFFSETTO:-0300',
    'TZNAME:-03',
    'END:STANDARD',
    'END:VTIMEZONE',
  ]
  for (const a of list) {
    const [s, e] = absRange(a)
    const summary = a.artType ? `${a.clientName} — ${ART_LABEL[a.artType]}` : a.clientName
    const desc = [a.phone && `Telefone: ${a.phone}`, a.notes].filter(Boolean).join('\n')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${a.id}@${UID_DOMAIN}`,
      `DTSTAMP:${utcStamp(a.updatedAt)}`,
      `CREATED:${utcStamp(a.createdAt)}`,
      `LAST-MODIFIED:${utcStamp(a.updatedAt)}`,
      `DTSTART;TZID=${TIME_ZONE}:${localStamp(s)}`,
      `DTEND;TZID=${TIME_ZONE}:${localStamp(e)}`,
      `SUMMARY:${escapeText(summary)}`,
      `STATUS:${ICS_STATUS[a.status]}`,
    )
    if (a.location) lines.push(`LOCATION:${escapeText(a.location)}`)
    if (desc) lines.push(`DESCRIPTION:${escapeText(desc)}`)
    lines.push(
      `X-BOCAO-CLIENT:${escapeText(a.clientName)}`,
      `X-BOCAO-STATUS:${a.status}`,
      `X-BOCAO-COLOR:${a.balloonColor}`,
    )
    if (a.artType) lines.push(`X-BOCAO-ART:${a.artType}`)
    if (a.phone) lines.push(`X-BOCAO-PHONE:${escapeText(a.phone)}`)
    if (a.notes) lines.push(`X-BOCAO-NOTES:${escapeText(a.notes)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

// ---------- importação ----------

interface Prop {
  name: string
  params: Record<string, string>
  value: string
}

function unescapeText(s: string): string {
  return s.replace(/\\([\\;,nN])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))
}

function parseLine(line: string): Prop | null {
  // separa no primeiro ":" fora de aspas
  let inQuote = false
  let idx = -1
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') inQuote = !inQuote
    else if (c === ':' && !inQuote) {
      idx = i
      break
    }
  }
  if (idx < 0) return null
  const [name, ...paramParts] = line.slice(0, idx).split(';')
  const params: Record<string, string> = {}
  for (const p of paramParts) {
    const eq = p.indexOf('=')
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '')
  }
  return { name: name.toUpperCase(), params, value: line.slice(idx + 1) }
}

/** Converte DTSTART/DTEND em minutos absolutos locais (São Paulo). */
function parseDateTime(p: Prop): number | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(p.value.trim())
  if (!m) return null
  const [, y, mo, d, hh, mi, , z] = m
  if (hh === undefined) return dayNumber(`${y}-${mo}-${d}`) * MIN_PER_DAY // dia inteiro
  if (z) {
    const local = nowInSaoPaulo(new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mi)))
    return dayNumber(local.date) * MIN_PER_DAY + local.minutes
  }
  // com TZID ou "flutuante": tratamos como hora local
  return dayNumber(`${y}-${mo}-${d}`) * MIN_PER_DAY + Number(hh) * 60 + Number(mi)
}

function parseDuration(v: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim())
  if (!m) return null
  const [, , w, d, h, mi] = m
  return (Number(w ?? 0) * 7 + Number(d ?? 0)) * MIN_PER_DAY + Number(h ?? 0) * 60 + Number(mi ?? 0)
}

function parseStamp(v: string | undefined): string | undefined {
  if (!v) return undefined
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/.exec(v.trim())
  if (!m) return undefined
  const [, y, mo, d, h, mi, s] = m
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)).toISOString()
}

const STATUS_FROM_ICS: Record<string, Status> = {
  TENTATIVE: 'pendente',
  CONFIRMED: 'confirmado',
  CANCELLED: 'cancelado',
}

/** Lê um .ics e devolve agendamentos. O UID vira o ID — reimportar não duplica. */
export function parseICS(text: string): Appointment[] {
  const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
  const out: Appointment[] = []
  let ev: Prop[] | null = null
  let depth = 0 // ignora VALARM e outros blocos dentro do evento
  for (const line of lines) {
    if (!line.trim()) continue
    const upper = line.toUpperCase()
    if (upper === 'BEGIN:VEVENT') {
      ev = []
      depth = 0
      continue
    }
    if (!ev) continue
    if (upper.startsWith('BEGIN:')) {
      depth++
      continue
    }
    if (upper === 'END:VEVENT') {
      const a = eventToAppointment(ev)
      if (a) out.push(a)
      ev = null
      continue
    }
    if (upper.startsWith('END:')) {
      depth--
      continue
    }
    if (depth > 0) continue
    const p = parseLine(line)
    if (p) ev.push(p)
  }
  return out
}

function eventToAppointment(props: Prop[]): Appointment | null {
  const get = (n: string) => props.find((p) => p.name === n)
  const text = (n: string) => {
    const p = get(n)
    return p ? unescapeText(p.value) : undefined
  }
  const uid = text('UID')
  const dtstart = get('DTSTART')
  if (!uid || !dtstart) return null
  const start = parseDateTime(dtstart)
  if (start === null) return null

  let duration = 60
  const dtend = get('DTEND')
  const dur = get('DURATION')
  if (dtend) {
    const end = parseDateTime(dtend)
    if (end !== null && end >= start) duration = end - start
  } else if (dur) {
    duration = parseDuration(dur.value) ?? duration
  } else if (!/T/.test(dtstart.value)) {
    duration = MIN_PER_DAY
  }

  const suffix = `@${UID_DOMAIN}`
  const id = uid.endsWith(suffix) ? uid.slice(0, -suffix.length) : uid
  const icsStatus = text('STATUS')?.toUpperCase()

  return sanitizeAppointment({
    id,
    clientName: text('X-BOCAO-CLIENT') ?? text('SUMMARY') ?? 'Sem nome',
    date: fromDayNumber(Math.floor(start / MIN_PER_DAY)),
    startTime: `${pad(Math.floor((start % MIN_PER_DAY) / 60))}:${pad(start % 60)}`,
    durationMin: duration,
    status: text('X-BOCAO-STATUS') ?? (icsStatus ? STATUS_FROM_ICS[icsStatus] : undefined),
    balloonColor: text('X-BOCAO-COLOR'),
    artType: text('X-BOCAO-ART') as ArtType | undefined,
    location: text('LOCATION'),
    phone: text('X-BOCAO-PHONE'),
    notes: text('X-BOCAO-NOTES') ?? (text('X-BOCAO-CLIENT') ? undefined : text('DESCRIPTION')),
    createdAt: parseStamp(text('CREATED')),
    updatedAt: parseStamp(text('LAST-MODIFIED')) ?? parseStamp(text('DTSTAMP')),
  })
}
