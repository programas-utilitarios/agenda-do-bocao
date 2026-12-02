export type SaveResult = 'shared' | 'downloaded' | 'cancelled'

/** Celular/tablet (toque como entrada principal). */
function isTouchDevice(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
}

function downloadViaLink(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // dá tempo do navegador começar o download antes de liberar a memória
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Salva um arquivo gerado pelo app.
 * - No celular: abre o menu de compartilhar (salvar em Arquivos, Drive, WhatsApp…),
 *   que funciona até no app instalado no iPhone, onde o download comum falha.
 * - No computador (ou se o celular não aceitar compartilhar esse tipo): download normal.
 */
export async function saveFile(name: string, text: string, type: string): Promise<SaveResult> {
  const file = new File([text], name, { type })
  if (isTouchDevice() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
      // outro erro (ex.: permissão): cai para o download comum
    }
  }
  downloadViaLink(file)
  return 'downloaded'
}
