import { describe, expect, it } from 'vitest'
import type { Appointment } from './types'
import { addDays, monthGrid, nowInSaoPaulo, startOfWeek, weekday } from './dates'
import { endInfo, entriesForDay, findConflicts, nextEntryId, overlaps, searchByName } from './schedule'
import { parseICS, toICS, triggerFor } from './ics'
import { normalizeReminders } from './types'
import { detectPlatform, googleCalendarUrl } from './phoneCalendar'
import { mergeAppointments } from './merge'
import { parseBackupJSON, toBackupJSON } from './backup'

let seq = 0
function appt(p: Partial<Appointment>): Appointment {
  seq++
  return {
    id: p.id ?? `a${seq}`,
    clientName: p.clientName ?? `Cliente ${seq}`,
    date: p.date ?? '2026-12-05',
    startTime: p.startTime ?? '10:00',
    durationMin: p.durationMin ?? 60,
    status: p.status ?? 'pendente',
    balloonColor: p.balloonColor ?? 'rosa',
    createdAt: p.createdAt ?? '2026-12-01T10:00:00.000Z',
    updatedAt: p.updatedAt ?? '2026-12-01T10:00:00.000Z',
    ...p,
  }
}

describe('datas', () => {
  it('semana começa no domingo', () => {
    expect(weekday('2026-12-06')).toBe(0) // domingo
    expect(startOfWeek('2026-12-02')).toBe('2026-11-29')
  })
  it('soma dias atravessando mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })
  it('grade do mês cobre todos os dias', () => {
    const g = monthGrid(2026, 12)
    expect(g[0][0]).toBe('2026-11-29')
    expect(g.flat()).toContain('2026-12-31')
    expect(g.every((w) => w.length === 7)).toBe(true)
  })
  it('hora atual no fuso de São Paulo', () => {
    // 02:30 UTC = 23:30 do dia anterior em São Paulo
    expect(nowInSaoPaulo(new Date('2026-12-02T02:30:00Z'))).toEqual({ date: '2026-12-01', minutes: 23 * 60 + 30 })
  })
})

describe('sobreposição de horários', () => {
  it('detecta sobreposição parcial', () => {
    expect(overlaps(appt({ startTime: '10:00', durationMin: 60 }), appt({ startTime: '10:30', durationMin: 60 }))).toBe(true)
  })
  it('horários encostados não conflitam', () => {
    expect(overlaps(appt({ startTime: '10:00', durationMin: 60 }), appt({ startTime: '11:00', durationMin: 30 }))).toBe(false)
  })
  it('um dentro do outro', () => {
    expect(overlaps(appt({ startTime: '09:00', durationMin: 240 }), appt({ startTime: '10:00', durationMin: 15 }))).toBe(true)
  })
  it('dias diferentes não conflitam', () => {
    expect(overlaps(appt({ date: '2026-12-05' }), appt({ date: '2026-12-06' }))).toBe(false)
  })
  it('ignora cancelados e o próprio agendamento', () => {
    const a = appt({ id: 'x' })
    const all = [a, appt({ status: 'cancelado' }), appt({ startTime: '10:45' })]
    const c = findConflicts(a, all)
    expect(c).toHaveLength(1)
    expect(c[0].startTime).toBe('10:45')
  })
})

describe('meia-noite', () => {
  const night = appt({ id: 'noite', date: '2026-12-05', startTime: '23:00', durationMin: 120 })
  it('calcula o fim no dia seguinte', () => {
    expect(endInfo(night)).toEqual({ time: '01:00', date: '2026-12-06', daysLater: 1 })
  })
  it('conflita com algo na madrugada seguinte', () => {
    expect(overlaps(night, appt({ date: '2026-12-06', startTime: '00:30', durationMin: 30 }))).toBe(true)
    expect(overlaps(night, appt({ date: '2026-12-06', startTime: '01:00', durationMin: 30 }))).toBe(false)
  })
  it('aparece no dia seguinte como continuação', () => {
    const next = entriesForDay([night, appt({ date: '2026-12-06', startTime: '00:15' })], '2026-12-06')
    expect(next.map((e) => [e.appt.id, e.continued])).toEqual([
      ['noite', true],
      [expect.any(String), false],
    ])
    expect(entriesForDay([night], '2026-12-07')).toHaveLength(0)
  })
  it('conflito atravessando a virada do ano', () => {
    const ny = appt({ date: '2026-12-31', startTime: '23:30', durationMin: 90 })
    expect(overlaps(ny, appt({ date: '2027-01-01', startTime: '00:00', durationMin: 15 }))).toBe(true)
  })
})

describe('ordenação do dia', () => {
  it('ordena por horário, independente da ordem de criação', () => {
    const list = [
      appt({ clientName: 'C', startTime: '15:00' }),
      appt({ clientName: 'A', startTime: '08:00' }),
      appt({ clientName: 'B', startTime: '09:45' }),
      appt({ clientName: 'outro dia', date: '2026-12-04', startTime: '07:00' }),
    ]
    expect(entriesForDay(list, '2026-12-05').map((e) => e.appt.clientName)).toEqual(['A', 'B', 'C'])
  })
  it('mesmo horário: o mais curto primeiro, depois por nome', () => {
    const list = [
      appt({ clientName: 'Zé', startTime: '10:00', durationMin: 30 }),
      appt({ clientName: 'Ana', startTime: '10:00', durationMin: 90 }),
      appt({ clientName: 'Bia', startTime: '10:00', durationMin: 30 }),
    ]
    expect(entriesForDay(list, '2026-12-05').map((e) => e.appt.clientName)).toEqual(['Bia', 'Zé', 'Ana'])
  })
  it('próximo do dia ignora passados, concluídos e cancelados', () => {
    const list = [
      appt({ id: 'p', startTime: '08:00', durationMin: 60 }),
      appt({ id: 'c', startTime: '10:00', status: 'concluido' }),
      appt({ id: 'x', startTime: '11:00', status: 'cancelado' }),
      appt({ id: 'n', startTime: '12:00' }),
    ]
    const entries = entriesForDay(list, '2026-12-05')
    expect(nextEntryId(entries, '2026-12-05', '2026-12-05', 9 * 60 + 30)).toBe('n')
    expect(nextEntryId(entries, '2026-12-05', '2026-12-05', 8 * 60 + 30)).toBe('p') // em andamento
    expect(nextEntryId(entries, '2026-12-05', '2026-12-04', 0)).toBeNull()
  })
})

describe('busca', () => {
  it('ignora acentos e maiúsculas', () => {
    const list = [appt({ clientName: 'José Antônio' }), appt({ clientName: 'Maria' })]
    expect(searchByName(list, 'jose anto').map((a) => a.clientName)).toEqual(['José Antônio'])
  })
})

describe('.ics', () => {
  const list = [
    appt({
      id: '1b4e28ba-2fa1-11d2-883f-0016d3cca427',
      clientName: 'Festa da Lu; com vírgula, e barra \\',
      date: '2026-12-05',
      startTime: '23:15',
      durationMin: 90,
      status: 'confirmado',
      balloonColor: 'turquesa',
      artType: 'arco',
      location: 'Rua A, 10',
      phone: '11 99999-0000',
      notes: 'Linha 1\nLinha 2 com acentuação bem comprida para forçar a dobra da linha no arquivo ics ✨🎈',
    }),
  ]
  const ics = toICS(list)

  it('gera VEVENT com UID, fuso e horário local sem UTC', () => {
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('UID:1b4e28ba-2fa1-11d2-883f-0016d3cca427@agenda-do-bocao')
    expect(ics).toContain('DTSTART;TZID=America/Sao_Paulo:20261205T231500')
    expect(ics).toContain('DTEND;TZID=America/Sao_Paulo:20261206T004500')
    expect(ics).toContain('STATUS:CONFIRMED')
    expect(ics.includes('\r\n')).toBe(true)
  })
  it('linhas dobradas com no máximo 75 octetos', () => {
    const enc = new TextEncoder()
    for (const line of ics.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75)
  })
  it('ida e volta preserva os dados', () => {
    const back = parseICS(ics)
    expect(back).toHaveLength(1)
    const { createdAt: _c, updatedAt: _u, ...rest } = back[0]
    const { createdAt: _c2, updatedAt: _u2, ...orig } = list[0]
    void _c; void _u; void _c2; void _u2
    expect(rest).toEqual(orig)
  })
  it('lê eventos de outros apps (UTC e DURATION)', () => {
    const ext = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:abc123@google.com',
      'DTSTART:20261210T130000Z',
      'DURATION:PT1H30M',
      'SUMMARY:Reunião\\, cliente',
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n')
    const [a] = parseICS(ext)
    expect(a.id).toBe('abc123@google.com')
    expect(a.date).toBe('2026-12-10')
    expect(a.startTime).toBe('10:00') // 13:00Z = 10:00 em São Paulo
    expect(a.durationMin).toBe(90)
    expect(a.clientName).toBe('Reunião, cliente')
  })
})

describe('importação sem duplicar', () => {
  const base = appt({ id: 'same', clientName: 'Original', updatedAt: '2026-12-01T10:00:00.000Z' })

  it('reimportar o mesmo .ics não duplica', () => {
    const first = mergeAppointments([], parseICS(toICS([base])))
    const second = mergeAppointments(first.list, parseICS(toICS([base])))
    expect(first.added).toBe(1)
    expect(second.added).toBe(0)
    expect(second.list).toHaveLength(1)
  })
  it('versão mais nova substitui, mais velha é ignorada', () => {
    const newer = { ...base, clientName: 'Editado', updatedAt: '2026-12-02T10:00:00.000Z' }
    const r1 = mergeAppointments([base], [newer])
    expect(r1.updated).toBe(1)
    expect(r1.list[0].clientName).toBe('Editado')
    const r2 = mergeAppointments([newer], [base])
    expect(r2.unchanged).toBe(1)
    expect(r2.list[0].clientName).toBe('Editado')
  })
  it('backup JSON ida e volta e merge', () => {
    const json = toBackupJSON([base, appt({ id: 'outro' })])
    const { appointments, invalid } = parseBackupJSON(json)
    expect(invalid).toBe(0)
    const r = mergeAppointments([base], appointments)
    expect(r.added).toBe(1)
    expect(r.list).toHaveLength(2)
  })
  it('backup inválido dá erro amigável e descarta itens ruins', () => {
    expect(() => parseBackupJSON('{nao é json')).toThrow(/backup/)
    const { appointments, invalid } = parseBackupJSON(JSON.stringify([{ id: 'x' }, base]))
    expect(appointments).toHaveLength(1)
    expect(invalid).toBe(1)
  })
})

describe('lembretes', () => {
  it('normaliza: sem repetir, sem inválidos, do mais cedo para o mais tarde', () => {
    expect(normalizeReminders([120, '1440', 120, -5, 'x', 0, 99999])).toEqual([1440, 120, 0])
    expect(normalizeReminders(undefined)).toEqual([])
  })
  it('gatilho do alarme no formato do calendário', () => {
    expect(triggerFor(1440)).toBe('-P1D')
    expect(triggerFor(120)).toBe('-PT2H')
    expect(triggerFor(90)).toBe('-PT1H30M')
    expect(triggerFor(30)).toBe('-PT30M')
    expect(triggerFor(0)).toBe('PT0M')
  })
  it('.ics leva um alarme por lembrete e volta igual na importação', () => {
    const a = appt({ id: 'lemb', clientName: 'Festa', reminders: [1440, 120], status: 'confirmado' })
    const ics = toICS([a])
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2)
    expect(ics).toContain('TRIGGER:-P1D')
    expect(ics).toContain('TRIGGER:-PT2H')
    expect(parseICS(ics)[0].reminders).toEqual([1440, 120])
  })
  it('cancelado ou concluído não gera alarme', () => {
    expect(toICS([appt({ reminders: [60], status: 'cancelado' })])).not.toContain('VALARM')
    expect(toICS([appt({ reminders: [60], status: 'concluido' })])).not.toContain('VALARM')
  })
  it('lê alarmes de eventos de outros apps', () => {
    const ext = [
      'BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:x1@outro', 'DTSTART:20261210T130000Z', 'DURATION:PT1H', 'SUMMARY:Teste',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER;VALUE=DATE-TIME:20261210T120000Z', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\n')
    expect(parseICS(ext)[0].reminders).toEqual([15])
  })
  it('backup JSON guarda os lembretes', () => {
    const { appointments } = parseBackupJSON(toBackupJSON([appt({ id: 'b', reminders: [0, 60] })]))
    expect(appointments[0].reminders).toEqual([60, 0])
  })
})

describe('calendário do celular', () => {
  it('link do Google Agenda com horário local e fuso de São Paulo', () => {
    const url = new URL(googleCalendarUrl(appt({ clientName: 'Ana', date: '2026-12-05', startTime: '23:30', durationMin: 90, location: 'Salão' })))
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
    expect(url.searchParams.get('text')).toBe('Ana')
    expect(url.searchParams.get('dates')).toBe('20261205T233000/20261206T010000')
    expect(url.searchParams.get('ctz')).toBe('America/Sao_Paulo')
    expect(url.searchParams.get('location')).toBe('Salão')
  })
  it('reconhece iPhone, Android e computador', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5)).toBe('ios')
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios') // iPad
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; SM-A546E)', 5)).toBe('android')
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0)).toBe('other')
  })
})
