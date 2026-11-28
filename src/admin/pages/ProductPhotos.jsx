import { useRef, useState } from 'react'
import { GripVertical, RefreshCw, Star, Trash2 } from 'lucide-react'
import { addImage, deleteImage, listImages, reorderImages, replaceImage, updateImage } from '../../services/admin'
import { altFromFilename, prepareImage, useConfirm, useDragSort, useLoad, useToast } from '../lib'
import { Card, Spinner } from '../ui/Kit'
import ImageDrop from '../ui/ImageDrop'

/**
 * Saved product → photos live in Supabase (upload / reorder / replace / delete).
 * New product   → photos are staged locally and uploaded right after the first save.
 */
export default function ProductPhotos({ productId, productName, staged, onStage, onChange }) {
  return productId ? (
    <SavedPhotos productId={productId} productName={productName} onChange={onChange} />
  ) : (
    <StagedPhotos staged={staged} onStage={onStage} />
  )
}

function SavedPhotos({ productId, productName, onChange }) {
  const toast = useToast()
  const confirm = useConfirm()
  const { data: images, loading, reload, setData } = useLoad(() => listImages(productId), [productId])
  const [busy, setBusy] = useState(false)
  const [replacing, setReplacing] = useState(null)
  const replaceInput = useRef(null)
  const list = images ?? []

  async function run(fn, success) {
    setBusy(true)
    try {
      await fn()
      if (success) toast(success)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
      reload()
      onChange?.()
    }
  }

  const persistOrder = (next) => {
    setData(next)
    run(() => reorderImages(next.map((i) => i.id)), 'Photo order saved')
  }
  const drag = useDragSort(list, persistOrder, { disabled: busy })

  const upload = (files) =>
    run(async () => {
      for (const [i, f] of files.entries()) await addImage(productId, f, { alt: altFromFilename(f.name), position: list.length + i })
    }, files.length === 1 ? 'Photo uploaded' : `${files.length} photos uploaded`)

  async function onReplace(file) {
    const img = replacing
    setReplacing(null)
    if (!file || !img) return
    run(async () => replaceImage(img, await prepareImage(file)), 'Photo replaced')
  }

  return (
    <Card
      title="Photos"
      description="The first photo is the cover. The second appears when shoppers hover a product card. Drag to reorder."
      actions={busy && <Spinner />}
    >
      <div id="photos" className="a-photos">
        {loading && <div className="a-photo a-skel" />}
        {list.map((img, i) => (
          <figure key={img.id} className={`a-photo ${drag.cls(i)}`} {...drag.props(img, i)}>
            <div className="a-photo__img">
              <img src={img.url} alt={img.alt} loading="lazy" />
              {i === 0 && <span className="a-photo__cover">Cover</span>}
              <span className="a-photo__grip">
                <GripVertical size={15} />
              </span>
              <div className="a-photo__tools">
                {i > 0 && (
                  <button type="button" title="Make cover" aria-label="Make cover" onClick={() => persistOrder([img, ...list.filter((x) => x.id !== img.id)])}>
                    <Star size={15} />
                  </button>
                )}
                <button
                  type="button"
                  title="Replace image"
                  aria-label="Replace image"
                  onClick={() => {
                    setReplacing(img)
                    replaceInput.current?.click()
                  }}
                >
                  <RefreshCw size={15} />
                </button>
                <button
                  type="button"
                  title="Delete"
                  aria-label="Delete photo"
                  className="is-danger"
                  onClick={async () =>
                    (await confirm({ title: 'Delete this photo?', body: 'It will be removed from the website immediately.', confirmLabel: 'Delete', danger: true })) &&
                    run(() => deleteImage(img), 'Photo deleted')
                  }
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <input
              className="a-photo__alt"
              defaultValue={img.alt}
              placeholder={`Describe it, e.g. “${productName || 'Product'} — front view”`}
              aria-label="Alt text"
              onBlur={(e) => e.target.value !== img.alt && run(() => updateImage(img.id, { alt: e.target.value }), 'Alt text saved')}
            />
          </figure>
        ))}
        <ImageDrop onFiles={upload} onError={(e) => toast(e.message, 'error')} busy={busy} compact={list.length > 0} />
      </div>
      <input ref={replaceInput} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => onReplace(e.target.files[0])} />
      {!loading && !list.length && <p className="a-muted a-small">No photos yet — the website shows generated placeholder art until you add some.</p>}
    </Card>
  )
}

function StagedPhotos({ staged, onStage }) {
  const toast = useToast()
  const drag = useDragSort(staged, onStage)
  return (
    <Card title="Photos" description="Added photos upload when you create the product. The first one is the cover.">
      <div className="a-photos">
        {staged.map((s, i) => (
          <figure key={s.preview} className={`a-photo ${drag.cls(i)}`} {...drag.props(s, i)}>
            <div className="a-photo__img">
              <img src={s.preview} alt="" />
              {i === 0 && <span className="a-photo__cover">Cover</span>}
              <div className="a-photo__tools">
                <button type="button" aria-label="Remove" className="is-danger" onClick={() => onStage(staged.filter((x) => x !== s))}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <input
              className="a-photo__alt"
              value={s.alt}
              placeholder="Alt text"
              aria-label="Alt text"
              onChange={(e) => onStage(staged.map((x) => (x === s ? { ...x, alt: e.target.value } : x)))}
            />
          </figure>
        ))}
        <ImageDrop
          compact={staged.length > 0}
          onError={(e) => toast(e.message, 'error')}
          onFiles={(files) => onStage([...staged, ...files.map((file) => ({ file, alt: altFromFilename(file.name), preview: URL.createObjectURL(file) }))])}
        />
      </div>
    </Card>
  )
}
