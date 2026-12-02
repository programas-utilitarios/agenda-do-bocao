/** Só os dígitos do telefone. */
export function digits(phone: string): string {
  return phone.replace(/\D/g, '')
}

/**
 * Link do WhatsApp (wa.me). Números brasileiros sem DDI ganham o 55.
 * Retorna null se não houver dígitos suficientes.
 */
export function whatsappLink(phone: string): string | null {
  let n = digits(phone)
  if (n.length < 8) return null
  n = n.replace(/^0+/, '') // tira o 0 de "0 11 ..."
  if (!(n.startsWith('55') && n.length >= 12)) n = '55' + n
  return `https://wa.me/${n}`
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}
