/**
 * Serviço "evento" da Agenda do Bocão (Cloudflare Worker, plano grátis).
 *
 * Por que existe: no iPhone, um site não consegue pôr um evento direto no
 * Calendário. Mas quando o iPhone abre um link da internet que responde com
 * um arquivo de calendário (text/calendar), ele mostra na hora a tela
 * "Adicionar ao Calendário", com os lembretes (alarmes) do evento.
 *
 * O app monta o evento (.ics) e manda dentro do próprio link (?c=..., base64url).
 * Este serviço só devolve o mesmo conteúdo com o tipo certo. Não guarda nada.
 */

const MAX_BYTES = 16 * 1024
const PRODID = 'PRODID:-//Agenda do Bocao//PT-BR'

function fromBase64Url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

/** Aceita só calendários gerados pela agenda: evita uso do serviço para outra coisa. */
export function validIcs(text) {
  if (text.length > MAX_BYTES) return false
  const lines = text.split(/\r?\n/)
  if (lines[0] !== 'BEGIN:VCALENDAR') return false
  if (!lines.includes(PRODID)) return false
  if (text.trimEnd().split(/\r?\n/).pop() !== 'END:VCALENDAR') return false
  const events = lines.filter((l) => l === 'BEGIN:VEVENT').length
  return events >= 1 && events <= 5
}

function safeFileName(text) {
  const m = /^SUMMARY:(.*)$/m.exec(text)
  const base = (m?.[1] ?? 'evento')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 _-]/g, '')
    .trim()
    .slice(0, 40)
  return (base || 'evento').replace(/\s+/g, '-') + '.ics'
}

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Método não permitido', { status: 405 })
    }
    const url = new URL(request.url)
    const c = url.searchParams.get('c')
    if (!c) {
      return new Response('Agenda do Bocão: serviço de eventos no ar.', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
    let ics
    try {
      ics = fromBase64Url(c)
    } catch {
      return new Response('Link de evento inválido.', { status: 400 })
    }
    if (!validIcs(ics)) return new Response('Link de evento inválido.', { status: 400 })

    return new Response(request.method === 'HEAD' ? null : ics, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${safeFileName(ics)}"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      },
    })
  },
}
