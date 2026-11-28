import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
}

/** Centered dialog. */
export default function Modal({ open, onClose, size = 'md', children, label }) {
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="a-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`a-modal a-modal--${size}`} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

/** Right-hand slide-over panel for quick edits. */
export function Drawer({ open, onClose, title, subtitle, children, footer }) {
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="a-overlay a-overlay--drawer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="a-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <header className="a-drawer__head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="a-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <div className="a-drawer__body">{children}</div>
        {footer && <footer className="a-drawer__foot">{footer}</footer>}
      </aside>
    </div>,
    document.body,
  )
}
