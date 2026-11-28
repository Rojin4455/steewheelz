import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { MAX_UPLOAD_MB, prepareImage } from '../lib'
import { Spinner } from './Kit'

/**
 * Drag-and-drop / click-to-browse image picker.
 * Files are validated and optimised (WebP, ≤1800px) before `onFiles` runs.
 */
export default function ImageDrop({ onFiles, onError, multiple = true, busy, label, compact }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const [preparing, setPreparing] = useState(false)

  async function handle(list) {
    const files = [...list]
    if (!files.length) return
    setPreparing(true)
    try {
      const ready = []
      for (const f of files) ready.push(await prepareImage(f))
      await onFiles(multiple ? ready : ready.slice(0, 1))
    } catch (err) {
      onError?.(err)
    } finally {
      setPreparing(false)
      if (input.current) input.current.value = ''
    }
  }

  const working = busy || preparing
  return (
    <button
      type="button"
      className={`a-drop ${over ? 'is-over' : ''} ${compact ? 'a-drop--compact' : ''}`}
      disabled={working}
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        handle(e.dataTransfer.files)
      }}
    >
      {working ? <Spinner size={22} /> : <ImagePlus size={22} />}
      <strong>{working ? (preparing ? 'Optimising…' : 'Uploading…') : label ?? (multiple ? 'Drop photos or click to browse' : 'Drop an image or click')}</strong>
      {!compact && <small>JPG, PNG, WebP or AVIF · optimised automatically · up to {MAX_UPLOAD_MB} MB</small>}
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => handle(e.target.files)}
      />
    </button>
  )
}
