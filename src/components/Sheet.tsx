import { useEffect, useRef, type ReactNode } from 'react'
import { IconClose } from './Icons'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  /** "dialog" pequeno no centro (confirmações) ou "sheet" que sobe de baixo */
  variant?: 'sheet' | 'dialog'
}

/**
 * Folha que sobe da parte de baixo, usando <dialog> nativo:
 * prende o foco, fecha com Esc e devolve o foco ao botão que abriu.
 */
export function Sheet({ open, onClose, title, children, footer, variant = 'sheet' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // foco no primeiro campo marcado (ex.: nome do cliente), senão fica no diálogo
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`sheet sheet--${variant}`}
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // toque no fundo escurecido fecha
        if (e.target === ref.current) onClose()
      }}
    >
      {open && (
        <div className="sheet__panel">
          <header className="sheet__head">
            <h2 id="sheet-title" className="sheet__title">{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <IconClose />
            </button>
          </header>
          <div className="sheet__body">{children}</div>
          {footer && <footer className="sheet__foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
