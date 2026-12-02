import { useEffect } from 'react'

export interface ToastData {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
}

interface Props {
  toast: ToastData | null
  onDone: () => void
}

/** Aviso rápido na parte de baixo, com ação opcional (ex.: Desfazer). */
export function Toast({ toast, onDone }: Props) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onDone, toast.onAction ? 7000 : 3500)
    return () => clearTimeout(t)
  }, [toast, onDone])

  return (
    <div className="toast-zone" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.onAction && (
            <button
              type="button"
              className="toast__btn"
              onClick={() => {
                toast.onAction?.()
                onDone()
              }}
            >
              {toast.actionLabel ?? 'Desfazer'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
