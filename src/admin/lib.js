/**
 * Admin hooks & helpers (no components here — keeps React Fast Refresh happy).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'

/* ---------------------------------------------------------------- feedback contexts */

export const ToastContext = createContext(() => {})
export const ConfirmContext = createContext(async () => false)

/** toast('Saved') · toast('Could not save', 'error') */
export const useToast = () => useContext(ToastContext)

/** await confirm({ title, body, confirmLabel, danger }) → boolean */
export const useConfirm = () => useContext(ConfirmContext)

/* ---------------------------------------------------------------- data */

/** Load async data with `reload()` and optimistic `setData()`. */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    fn()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState((s) => ({ ...s, loading: false, error })))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), [])
  return { ...state, reload, setData }
}

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/* ---------------------------------------------------------------- unsaved changes */

/**
 * Warn before leaving with unsaved changes — both in-app navigation
 * (react-router blocker) and tab close / reload (beforeunload).
 * Returns the blocker so the page can render a confirm dialog.
 */
export function useUnsavedGuard(dirty) {
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])
  return useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
}

/* ---------------------------------------------------------------- drag & drop ordering */

/**
 * Minimal HTML5 drag-to-reorder for lists/tables.
 *   const drag = useDragSort(items, (next) => save(next))
 *   <tr {...drag.props(item, index)} className={drag.cls(index)}>
 */
export function useDragSort(items, onReorder, { disabled = false } = {}) {
  const from = useRef(null)
  const [over, setOver] = useState(null)

  const props = (_item, index) =>
    disabled
      ? {}
      : {
          draggable: true,
          onDragStart: (e) => {
            from.current = index
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', String(index))
          },
          onDragOver: (e) => {
            if (from.current === null) return
            e.preventDefault()
            setOver(index)
          },
          onDragLeave: () => setOver((o) => (o === index ? null : o)),
          onDrop: (e) => {
            e.preventDefault()
            const a = from.current
            from.current = null
            setOver(null)
            if (a === null || a === index) return
            const next = [...items]
            const [moved] = next.splice(a, 1)
            next.splice(index, 0, moved)
            onReorder(next)
          },
          onDragEnd: () => {
            from.current = null
            setOver(null)
          },
        }

  const move = (index, dir) => {
    const j = index + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    ;[next[index], next[j]] = [next[j], next[index]]
    onReorder(next)
  }

  return { props, move, cls: (index) => (over === index ? 'is-drop-target' : '') }
}

/* ---------------------------------------------------------------- formatting */

export const slugify = (s = '') =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const inr = (n) => (n === null || n === undefined || n === '' ? '—' : `₹${Number(n).toLocaleString('en-IN')}`)

export function timeAgo(date) {
  const s = Math.round((Date.now() - new Date(date).getTime()) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d} d ago`
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export const fmtDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/* ---------------------------------------------------------------- images */

export const MAX_UPLOAD_MB = 5
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

/**
 * Validate and shrink an image before upload: longest side ≤ 1800px,
 * re-encoded as WebP. Falls back to the original file if the browser
 * can't decode it or the result isn't smaller.
 */
export async function prepareImage(file, maxSide = 1800) {
  if (!ACCEPTED.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG, WebP or AVIF image.`)
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * scale)
    const h = Math.round(bmp.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
    bmp.close?.()
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.86))
    if (blob && (blob.size < file.size || scale < 1)) {
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
    }
  } catch {
    /* fall through to original */
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_UPLOAD_MB} MB.`)
  return file
}

export const altFromFilename = (name) => name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
