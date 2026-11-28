import { useId } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Search, X } from 'lucide-react'
import Modal from './Modal'

/* ---------------------------------------------------------------- layout */

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <header className="a-page-head">
      <div>
        {eyebrow && <span className="a-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="a-page-head__actions">{actions}</div>}
    </header>
  )
}

export function Card({ title, description, actions, children, className = '', pad = true }) {
  return (
    <section className={`a-card ${pad ? '' : 'a-card--flush'} ${className}`}>
      {(title || actions) && (
        <header className="a-card__head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

/* ---------------------------------------------------------------- form */

/**
 * Labelled form control. Pass the input as a child; `error` shows inline
 * validation, `count`/`max` shows a character counter.
 */
export function Field({ label, hint, error, children, wide, count, max, required }) {
  return (
    <div className={`a-field ${wide ? 'a-field--wide' : ''} ${error ? 'has-error' : ''}`}>
      {label && (
        <span className="a-field__label">
          {label}
          {required && <i aria-hidden="true">*</i>}
          {max ? (
            <small className={`a-field__count ${count > max ? 'is-over' : ''}`}>
              {count ?? 0}/{max}
            </small>
          ) : null}
        </span>
      )}
      {children}
      {error ? <small className="a-field__error">{error}</small> : hint && <small className="a-field__hint">{hint}</small>}
    </div>
  )
}

export function Switch({ checked, onChange, label, description, disabled }) {
  const id = useId()
  return (
    <label className={`a-switch-row ${disabled ? 'is-disabled' : ''}`} htmlFor={id}>
      <span>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        className={`a-switch ${checked ? 'is-on' : ''}`}
        onClick={() => onChange(!checked)}
      />
    </label>
  )
}

/** Compact switch for table cells. */
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`a-switch a-switch--sm ${checked ? 'is-on' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
    />
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', autoFocus }) {
  return (
    <div className="a-search">
      <Search size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} aria-label={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="a-segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={value === o.value ? 'is-active' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- display */

export function Badge({ tone = 'neutral', children }) {
  return <span className={`a-badge a-badge--${tone}`}>{children}</span>
}

export function Spinner({ size = 16 }) {
  return <Loader2 size={size} className="a-spin" />
}

export function Skeleton({ h = 16, w = '100%', r = 8, style }) {
  return <span className="a-skel" style={{ height: h, width: w, borderRadius: r, ...style }} />
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="a-table-skel">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }, (_, j) => (
            <Skeleton key={j} h={14} w={j === 0 ? '80%' : '60%'} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: I, title, children, action }) {
  return (
    <div className="a-empty">
      {I && (
        <span className="a-empty__icon">
          <I size={26} />
        </span>
      )}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="a-banner a-banner--error" role="alert">
      <span>{error.message ?? String(error)}</span>
      {onRetry && (
        <button className="a-btn a-btn--ghost a-btn--sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}

export function Pagination({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return total ? <div className="a-pager"><span>{total} result{total === 1 ? '' : 's'}</span></div> : null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="a-pager">
      <span>
        {from}–{to} of {total}
      </span>
      <div>
        <button className="a-icon-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        <span className="a-pager__num">
          {page} / {pages}
        </span>
        <button className="a-icon-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

/** Sticky bar shown while table rows are selected. */
export function BulkBar({ count, onClear, children }) {
  if (!count) return null
  return (
    <div className="a-bulkbar" role="toolbar" aria-label="Bulk actions">
      <strong>{count} selected</strong>
      <div className="a-bulkbar__actions">{children}</div>
      <button className="a-icon-btn" onClick={onClear} aria-label="Clear selection">
        <X size={16} />
      </button>
    </div>
  )
}

/** Confirm dialog for a react-router blocker (unsaved changes). */
export function UnsavedDialog({ blocker }) {
  const open = blocker.state === 'blocked'
  return (
    <Modal open={open} onClose={() => blocker.reset?.()} size="sm" label="Unsaved changes">
      <div className="a-confirm">
        <h2>Discard unsaved changes?</h2>
        <p>You have edits that haven’t been saved. If you leave now they’ll be lost.</p>
        <div className="a-confirm__actions">
          <button className="a-btn a-btn--ghost" onClick={() => blocker.reset?.()}>
            Keep editing
          </button>
          <button className="a-btn a-btn--danger" onClick={() => blocker.proceed?.()}>
            Discard changes
          </button>
        </div>
      </div>
    </Modal>
  )
}
