import { describe, expect, it } from 'vitest'
import worker, { validIcs } from './index.js'
import { toICS } from '../src/lib/ics'
import { calendarLink, toBase64Url } from '../src/lib/phoneCalendar'

const appt = {
  id: 'w1',
  clientName: 'Aniversário da Lívia',
  date: '2026-12-10',
  startTime: '15:00',
  durationMin: 120,
  status: 'confirmado',
  balloonColor: 'rosa',
  reminders: [1440, 120],
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const get = (url, method = 'GET') => worker.fetch(new Request(url, { method }))

describe('serviço de eventos (iPhone)', () => {
  it('devolve o evento do app como calendário, com acentos e lembretes', async () => {
    const link = calendarLink(appt, 'https://evento.exemplo.dev')
    expect(link.startsWith('https://evento.exemplo.dev/?c=')).toBe(true)
    const res = await get(link)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8')
    expect(res.headers.get('Content-Disposition')).toBe('inline; filename="Aniversario-da-Livia.ics"')
    const body = await res.text()
    expect(body).toBe(toICS([appt]))
    expect(body).toContain('SUMMARY:Aniversário da Lívia')
    expect(body).toContain('TRIGGER:-P1D')
    expect(body).toContain('TRIGGER:-PT2H')
  })
  it('link sem ?c responde que está no ar', async () => {
    const res = await get('https://evento.exemplo.dev/')
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('no ar')
  })
  it('recusa conteúdo que não é calendário da agenda', async () => {
    const html = toBase64Url('<html><script>alert(1)</script></html>')
    expect((await get(`https://e.dev/?c=${html}`)).status).toBe(400)
    const outro = toBase64Url('BEGIN:VCALENDAR\r\nPRODID:-//Outro//\r\nBEGIN:VEVENT\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n')
    expect((await get(`https://e.dev/?c=${outro}`)).status).toBe(400)
    expect((await get('https://e.dev/?c=%%%')).status).toBe(400)
    expect((await get('https://e.dev/?c=abc', 'POST')).status).toBe(405)
  })
  it('limita o tamanho e a quantidade de eventos', () => {
    const many = toICS(Array.from({ length: 6 }, (_, i) => ({ ...appt, id: `x${i}` })))
    expect(validIcs(toICS([appt]))).toBe(true)
    expect(validIcs(many)).toBe(false)
  })
})
