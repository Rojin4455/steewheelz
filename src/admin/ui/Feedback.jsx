import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { ConfirmContext, ToastContext } from '../lib'
import Modal from './Modal'

const ICON = { success: CheckCircle2, error: XCircle, info: Info }

/** Provides toast() and confirm() to the whole admin. */
export default function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  const resolver = useRef(null)

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback(
    (message, type = 'success') => {
      const id = crypto.randomUUID()
      setToasts((t) => [...t.slice(-3), { id, message, type }])
      setTimeout(() => dismiss(id), type === 'error' ? 7000 : 3500)
    },
    [dismiss],
  )

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setDialog({ confirmLabel: 'Confirm', ...opts })
      }),
    [],
  )

  const close = (result) => {
    resolver.current?.(result)
    resolver.current = null
    setDialog(null)
  }

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}

        <div className="a-toasts" role="status" aria-live="polite">
          {toasts.map((t) => {
            const I = ICON[t.type] ?? Info
            return (
              <div key={t.id} className={`a-toast a-toast--${t.type}`}>
                <I size={18} />
                <span>{t.message}</span>
                <button onClick={() => dismiss(t.id)} aria-label="Dismiss">
                  <X size={15} />
                </button>
              </div>
            )
          })}
        </div>

        <Modal open={!!dialog} onClose={() => close(false)} size="sm">
          {dialog && <ConfirmBody dialog={dialog} onClose={close} />}
        </Modal>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  )
}

function ConfirmBody({ dialog, onClose }) {
  const btn = useRef(null)
  useEffect(() => btn.current?.focus(), [])
  return (
    <div className="a-confirm">
      <span className={`a-confirm__icon ${dialog.danger ? 'is-danger' : ''}`}>
        <AlertTriangle size={22} />
      </span>
      <h2>{dialog.title}</h2>
      {dialog.body && <p>{dialog.body}</p>}
      <div className="a-confirm__actions">
        <button className="a-btn a-btn--ghost" onClick={() => onClose(false)}>
          {dialog.cancelLabel ?? 'Cancel'}
        </button>
        <button ref={btn} className={`a-btn ${dialog.danger ? 'a-btn--danger' : 'a-btn--primary'}`} onClick={() => onClose(true)}>
          {dialog.confirmLabel}
        </button>
      </div>
    </div>
  )
}
