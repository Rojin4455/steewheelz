import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, FolderTree, GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react'
import { deleteCategory, isAvailable, listCategories, pathFromPublicUrl, removeFile, reorder, saveCategory, uploadFile } from '../../services/admin'
import { placeholderImage } from '../../lib/placeholderArt'
import { slugify, useConfirm, useDebounced, useDragSort, useLoad, useToast } from '../lib'
import { Badge, Card, EmptyState, ErrorBanner, Field, PageHeader, Skeleton, Spinner, Switch, Toggle } from '../ui/Kit'
import { Drawer } from '../ui/Modal'
import ImageDrop from '../ui/ImageDrop'

const ART_TYPES = ['fuel', 'burger', 'chicken', 'garage', 'carwash', 'shop', 'civic']
const EMPTY = { name: '', slug: '', tagline: '', description: '', cover_url: '', is_active: true, art: { type: 'shop', backdrop: ['#fbf4e2', '#ecd9ac'] } }

export default function Categories() {
  const toast = useToast()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload, setData } = useLoad(listCategories)
  const list = data ?? []
  const editId = params.get('edit')
  const editing = editId === 'new' ? EMPTY : list.find((c) => c.id === editId)

  const drag = useDragSort(list, async (next) => {
    const prev = data
    setData(next)
    try {
      await reorder('categories', next.map((c) => c.id))
      toast('Category order saved')
    } catch (err) {
      setData(prev)
      toast(err.message, 'error')
    }
  })

  const openEditor = (id) => setParams(id ? { edit: id } : {}, { replace: true })

  async function toggle(c) {
    setData((d) => d.map((x) => (x.id === c.id ? { ...x, is_active: !c.is_active } : x)))
    try {
      await saveCategory({ is_active: !c.is_active }, c.id)
      toast(c.is_active ? `“${c.name}” hidden from the website` : `“${c.name}” is visible`)
    } catch (err) {
      reload()
      toast(err.message, 'error')
    }
  }

  async function remove(c) {
    if (c.product_count > 0) {
      await confirm({
        title: `“${c.name}” still has ${c.product_count} product${c.product_count === 1 ? '' : 's'}`,
        body: 'Move those products to another category (or delete them) first. To hide the category instead, switch it off.',
        confirmLabel: 'OK',
        cancelLabel: 'Close',
      })
      return
    }
    if (!(await confirm({ title: `Delete “${c.name}”?`, body: 'This cannot be undone.', confirmLabel: 'Delete', danger: true }))) return
    try {
      await deleteCategory(c.id)
      toast('Category deleted')
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Collections shown on the home page, in the menu and in the shop filters. Drag to change their order."
        actions={
          <button className="a-btn a-btn--primary" onClick={() => openEditor('new')}>
            <Plus size={16} /> Add category
          </button>
        }
      />
      <ErrorBanner error={error} onRetry={reload} />

      {loading ? (
        <div className="a-cat-grid">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} h={250} r={18} />
          ))}
        </div>
      ) : !list.length ? (
        <Card>
          <EmptyState icon={FolderTree} title="No categories yet" action={<button className="a-btn a-btn--primary" onClick={() => openEditor('new')}><Plus size={16} /> Add category</button>} />
        </Card>
      ) : (
        <div className="a-cat-grid">
          {list.map((c, i) => (
            <article key={c.id} className={`a-cat ${drag.cls(i)} ${c.is_active ? '' : 'is-muted'}`} {...drag.props(c, i)}>
              <div className="a-cat__img">
                <img src={c.cover_url || placeholderImage(c.art, 'studio')} alt="" loading="lazy" />
                <span className="a-cat__grip" title="Drag to reorder">
                  <GripVertical size={16} />
                </span>
                <span className="a-cat__pos">{i + 1}</span>
              </div>
              <div className="a-cat__body">
                <div>
                  <h3>{c.name}</h3>
                  <small>{c.tagline}</small>
                </div>
                <div className="a-cat__meta">
                  <Badge tone={c.product_count ? 'neutral' : 'warn'}>
                    {c.product_count} product{c.product_count === 1 ? '' : 's'}
                  </Badge>
                  <Toggle checked={c.is_active} onChange={() => toggle(c)} label={c.is_active ? 'Visible — click to hide' : 'Hidden — click to show'} />
                </div>
                <div className="a-cat__actions">
                  <button className="a-btn a-btn--ghost a-btn--sm" onClick={() => openEditor(c.id)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <a className="a-icon-btn" href={`/shop/${c.slug}`} target="_blank" rel="noopener noreferrer" aria-label="View on site">
                    <ExternalLink size={15} />
                  </a>
                  <button className="a-icon-btn a-icon-btn--danger" onClick={() => remove(c)} aria-label="Delete">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <CategoryDrawer
          key={editId}
          category={editing}
          isNew={editId === 'new'}
          onClose={() => openEditor(null)}
          onSaved={() => {
            reload()
            openEditor(null)
          }}
        />
      )}
    </>
  )
}

function CategoryDrawer({ category, isNew, onClose, onSaved }) {
  const toast = useToast()
  const confirm = useConfirm()
  const initial = {
    ...EMPTY,
    ...category,
    tagline: category.tagline ?? '',
    description: category.description ?? '',
    cover_url: category.cover_url ?? '',
    art: { ...EMPTY.art, ...(category.art ?? {}) },
  }
  const [form, setForm] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newUpload, setNewUpload] = useState(null) // storage path uploaded in this session
  const [submitted, setSubmitted] = useState(false)
  const [slugFree, setSlugFree] = useState({})
  const slugQ = useDebounced(form.slug, 300)
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)

  useEffect(() => {
    if (!slugQ || slugQ === category.slug) return
    isAvailable('categories', 'slug', slugQ, category.id).then((ok) => setSlugFree((s) => ({ ...s, [slugQ]: ok })), () => {})
  }, [slugQ, category.slug, category.id])

  const set = (k, v) =>
    setForm((f) => {
      const n = { ...f, [k]: v }
      if (k === 'name' && !slugTouched) n.slug = slugify(v)
      return n
    })

  const errors = {}
  if (!form.name.trim()) errors.name = 'Required'
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) errors.slug = 'Lowercase letters, numbers and dashes only'
  else if (form.slug !== category.slug && slugFree[form.slug] === false) errors.slug = 'Another category already uses this URL'

  async function close() {
    if (dirty && !(await confirm({ title: 'Discard changes?', body: 'Your edits to this category haven’t been saved.', confirmLabel: 'Discard', danger: true }))) return
    if (newUpload) removeFile(newUpload).catch(() => {})
    onClose()
  }

  async function upload([file]) {
    setUploading(true)
    try {
      if (newUpload) await removeFile(newUpload).catch(() => {})
      const { path, url } = await uploadFile('categories', file)
      setNewUpload(path)
      set('cover_url', url)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  async function save() {
    setSubmitted(true)
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      await saveCategory(
        {
          name: form.name.trim(),
          slug: form.slug,
          tagline: form.tagline.trim() || null,
          description: form.description.trim() || null,
          cover_url: form.cover_url || null,
          is_active: form.is_active,
          art: form.art,
          ...(isNew ? { position: 999 } : {}),
        },
        isNew ? undefined : category.id,
      )
      // clean up a replaced/removed cover that lived in our storage bucket
      if (initial.cover_url && initial.cover_url !== form.cover_url) removeFile(pathFromPublicUrl(initial.cover_url)).catch(() => {})
      toast(isNew ? 'Category created' : 'Category saved')
      onSaved()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const backdrop = form.art.backdrop ?? EMPTY.art.backdrop

  return (
    <Drawer
      open
      onClose={close}
      title={isNew ? 'New category' : `Edit ${category.name}`}
      subtitle={isNew ? 'Add a new collection to the shop.' : `${category.product_count} products`}
      footer={
        <>
          <button className="a-btn a-btn--ghost" onClick={close}>
            Cancel
          </button>
          <button className="a-btn a-btn--primary" onClick={save} disabled={saving || uploading}>
            {saving && <Spinner />} {isNew ? 'Create category' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="a-form-grid a-form-grid--one">
        <Field label="Name" required error={(submitted || form.name !== initial.name) && errors.name}>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
        </Field>
        <Field label="URL" required error={errors.slug} hint={`/shop/${form.slug || '…'}`}>
          <div className="a-affix">
            <span>/shop/</span>
            <input
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true)
                set('slug', slugify(e.target.value))
              }}
            />
          </div>
        </Field>
        <Field label="Tagline" hint="Short line under the name on category cards">
          <input value={form.tagline} onChange={(e) => set('tagline', e.target.value)} />
        </Field>
        <Field label="Description" hint="Shown at the top of the category page" count={form.description.length} max={240}>
          <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>

        <Field label="Cover image" hint="Optional. Without one, illustrated artwork is generated from the settings below.">
          {form.cover_url ? (
            <div className="a-cover">
              <img src={form.cover_url} alt="" />
              <button type="button" className="a-icon-btn" onClick={() => set('cover_url', '')} aria-label="Remove cover">
                <X size={16} />
              </button>
            </div>
          ) : (
            <ImageDrop multiple={false} onFiles={upload} busy={uploading} onError={(e) => toast(e.message, 'error')} />
          )}
        </Field>

        {!form.cover_url && (
          <div className="a-art-row">
            <img src={placeholderImage(form.art, 'studio')} alt="" className="a-art-preview" />
            <div className="a-form-grid a-form-grid--one">
              <Field label="Artwork scene">
                <select value={form.art.type} onChange={(e) => set('art', { ...form.art, type: e.target.value })}>
                  {ART_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Backdrop colours">
                <div className="a-colors">
                  {[0, 1].map((i) => (
                    <input
                      key={i}
                      type="color"
                      value={backdrop[i]}
                      onChange={(e) => set('art', { ...form.art, backdrop: backdrop.map((c, j) => (j === i ? e.target.value : c)) })}
                      aria-label={`Backdrop colour ${i + 1}`}
                    />
                  ))}
                </div>
              </Field>
            </div>
          </div>
        )}

        <Switch checked={form.is_active} onChange={(v) => set('is_active', v)} label="Visible on website" description="Hidden categories (and their products) don’t appear in the shop" />
      </div>
    </Drawer>
  )
}
