import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, ExternalLink, Save, Trash2 } from 'lucide-react'
import {
  addImage,
  deleteProducts,
  duplicateProduct,
  getProduct,
  isAvailable,
  listCategories,
  listImages,
  saveProduct,
} from '../../services/admin'
import { placeholderGallery } from '../../lib/placeholderArt'
import ProductCard from '../../components/ProductCard'
import { slugify, timeAgo, useConfirm, useDebounced, useLoad, useToast, useUnsavedGuard } from '../lib'
import { Card, ErrorBanner, Field, PageHeader, Skeleton, Spinner, Switch, UnsavedDialog } from '../ui/Kit'
import ListEditor from '../ui/ListEditor'
import ProductPhotos from './ProductPhotos'

const AVAILABILITY = ['In stock', 'Made to order', 'Sold out']
const BADGES = ['Bestseller', 'New', 'Limited', 'LED Lit']
const SPEC_LABELS = ['Scale', 'Dimensions', 'Base', 'Materials', 'Lighting', 'Build time', 'Edition', 'Levels', 'Accessories']
const ART_TYPES = ['fuel', 'burger', 'chicken', 'garage', 'carwash', 'shop', 'civic']

const EMPTY = {
  name: '',
  slug: '',
  sku: '',
  category_id: '',
  price: '',
  compare_at_price: '',
  badge: '',
  featured: false,
  is_new: true,
  is_active: false,
  availability: 'In stock',
  short_description: '',
  description: '',
  highlights: [],
  specs: [
    { label: 'Scale', value: '1:64' },
    { label: 'Dimensions', value: '' },
  ],
  seo_title: '',
  seo_description: '',
  art: { type: 'shop' },
}

function toForm(row) {
  return {
    ...EMPTY,
    ...row,
    price: row.price ?? '',
    compare_at_price: row.compare_at_price ?? '',
    badge: row.badge ?? '',
    short_description: row.short_description ?? '',
    description: (row.description ?? []).join('\n\n'),
    highlights: row.highlights ?? [],
    specs: row.specs ?? [],
    seo_title: row.seo_title ?? '',
    seo_description: row.seo_description ?? '',
    art: row.art ?? {},
  }
}

function toRow(f) {
  const num = (v) => (v === '' || v === null ? null : Math.round(Number(v)))
  return {
    name: f.name.trim(),
    slug: f.slug.trim(),
    sku: f.sku.trim().toUpperCase(),
    category_id: f.category_id,
    price: num(f.price),
    compare_at_price: num(f.compare_at_price),
    badge: f.badge.trim() || null,
    featured: f.featured,
    is_new: f.is_new,
    is_active: f.is_active,
    availability: f.availability,
    short_description: f.short_description.trim() || null,
    description: f.description.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
    highlights: f.highlights.map((s) => s.trim()).filter(Boolean),
    specs: f.specs.map((s) => ({ label: s.label.trim(), value: s.value.trim() })).filter((s) => s.label && s.value),
    seo_title: f.seo_title.trim() || null,
    seo_description: f.seo_description.trim() || null,
    art: f.art,
  }
}

function validate(f, taken) {
  const e = {}
  if (!f.name.trim()) e.name = 'Give the product a name'
  if (!f.slug.trim()) e.slug = 'Required'
  else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Use lowercase letters, numbers and dashes only'
  else if (taken.slug) e.slug = 'Another product already uses this URL'
  if (!f.sku.trim()) e.sku = 'Required'
  else if (taken.sku) e.sku = 'Another product already uses this SKU'
  if (!f.category_id) e.category_id = 'Choose a category'
  if (f.price === '' || Number(f.price) < 0 || Number.isNaN(Number(f.price))) e.price = 'Enter a price (0 or more)'
  if (f.compare_at_price !== '' && Number(f.compare_at_price) <= Number(f.price))
    e.compare_at_price = 'Should be higher than the price — it shows as the “was” price'
  if (f.seo_title.length > 70) e.seo_title = 'Keep under 70 characters so it isn’t cut off in Google'
  if (f.seo_description.length > 160) e.seo_description = 'Keep under 160 characters'
  return e
}

export default function ProductEdit() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const cats = useLoad(listCategories)

  const [form, setForm] = useState(isNew ? EMPTY : null)
  const [original, setOriginal] = useState(isNew ? EMPTY : null)
  const [images, setImages] = useState([])
  const [staged, setStaged] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [meta, setMeta] = useState(null)

  useEffect(() => {
    if (isNew) return
    let alive = true
    getProduct(id)
      .then((row) => {
        if (!alive) return
        const f = toForm(row)
        setForm(f)
        setOriginal(f)
        setImages([...(row.images ?? [])].sort((a, b) => a.position - b.position))
        setMeta({ updated_at: row.updated_at, created_at: row.created_at })
      })
      .catch((err) => alive && setLoadError(err))
    return () => {
      alive = false
    }
  }, [id, isNew])

  // live uniqueness checks
  const slugQ = useDebounced(form?.slug ?? '', 350)
  const skuQ = useDebounced(form?.sku?.trim().toUpperCase() ?? '', 350)
  const [checked, setChecked] = useState({}) // 'slug:value' → available?
  useEffect(() => {
    if (!slugQ || slugQ === original?.slug) return
    isAvailable('products', 'slug', slugQ, id).then((ok) => setChecked((c) => ({ ...c, [`slug:${slugQ}`]: ok })), () => {})
  }, [slugQ, id, original?.slug])
  useEffect(() => {
    if (!skuQ || skuQ === original?.sku) return
    isAvailable('products', 'sku', skuQ, id).then((ok) => setChecked((c) => ({ ...c, [`sku:${skuQ}`]: ok })), () => {})
  }, [skuQ, id, original?.sku])
  const taken = {
    slug: !!form && form.slug !== original?.slug && checked[`slug:${form.slug}`] === false,
    sku: !!form && form.sku.trim().toUpperCase() !== original?.sku && checked[`sku:${form.sku.trim().toUpperCase()}`] === false,
  }

  const categoryId = form?.category_id || cats.data?.[0]?.id || ''
  const effective = form && { ...form, category_id: categoryId }
  const errors = effective ? validate(effective, taken) : {}
  const dirty = !!form && (JSON.stringify(effective) !== JSON.stringify({ ...original, category_id: original?.category_id || categoryId }) || staged.length > 0)
  const blocker = useUnsavedGuard(dirty && !saving)

  const set = (key, value) =>
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'name' && !slugTouched) next.slug = slugify(value)
      return next
    })
  const bind = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) })
  const showErr = (key) => (submitted || (form && form[key] !== original?.[key]) ? errors[key] : null)

  async function save(e) {
    e?.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) {
      toast('Fix the highlighted fields before saving', 'error')
      document.querySelector('.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setSaving(true)
    try {
      const row = await saveProduct(toRow(effective), id)
      if (isNew) {
        for (const [i, s] of staged.entries()) await addImage(row.id, s.file, { alt: s.alt, position: i })
        staged.forEach((s) => URL.revokeObjectURL(s.preview))
        setStaged([])
        toast(`“${row.name}” created${row.is_active ? ' and published' : ' as a draft'}`)
        setOriginal(effective)
        navigate(`/admin/products/${row.id}`, { replace: true })
      } else {
        const f = toForm(row)
        setForm(f)
        setOriginal(f)
        setMeta({ updated_at: row.updated_at, created_at: row.created_at })
        setSubmitted(false)
        toast('Changes saved')
      }
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    const ok = await confirm({
      title: `Delete “${form.name}”?`,
      body: 'The product and its photos will be removed from the website. This cannot be undone.',
      confirmLabel: 'Delete product',
      danger: true,
    })
    if (!ok) return
    try {
      setOriginal(form) // no unsaved-changes prompt
      await deleteProducts([id])
      toast('Product deleted')
      navigate('/admin/products')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  async function onDuplicate() {
    try {
      const copy = await duplicateProduct(id)
      toast('Duplicated as a draft')
      navigate(`/admin/products/${copy.id}`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  // ⌘S / Ctrl+S saves
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        document.getElementById('product-form')?.requestSubmit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const preview = useMemo(() => {
    if (!form) return null
    const photos = isNew ? staged.map((s) => ({ src: s.preview, alt: s.alt })) : images.map((i) => ({ src: i.url, alt: i.alt }))
    const imgs = photos.length ? photos : placeholderGallery(form.art)
    return {
      id: id ?? 'preview',
      slug: form.slug || 'preview',
      sku: form.sku,
      name: form.name || 'Product name',
      price: Number(form.price) || 0,
      compareAtPrice: form.compare_at_price ? Number(form.compare_at_price) : undefined,
      badge: form.badge || undefined,
      availability: form.availability,
      shortDescription: form.short_description || 'Short description appears here.',
      specs: Object.fromEntries(form.specs.map((s) => [s.label, s.value])),
      images: imgs,
      cover: imgs[0].src,
    }
  }, [form, images, staged, isNew, id])

  if (loadError) return <ErrorBanner error={loadError} />
  if (!form)
    return (
      <div className="a-edit">
        <div className="a-edit__main">
          <Skeleton h={48} w="40%" />
          <Skeleton h={260} />
          <Skeleton h={200} />
        </div>
        <div className="a-edit__side">
          <Skeleton h={220} />
        </div>
      </div>
    )

  const catName = cats.data?.find((c) => c.id === categoryId)?.name

  return (
    <form id="product-form" onSubmit={save} noValidate>
      <PageHeader
        eyebrow={
          <Link to="/admin/products" className="a-back">
            <ArrowLeft size={14} /> Products
          </Link>
        }
        title={isNew ? 'New product' : form.name || 'Untitled product'}
        description={meta ? `Last updated ${timeAgo(meta.updated_at)}` : 'Fill in the details, add photos and publish when ready.'}
        actions={
          !isNew && (
            <a className="a-btn a-btn--ghost" href={`/product/${original.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} /> View on site
            </a>
          )
        }
      />

      <div className="a-edit">
        <div className="a-edit__main">
          <Card title="Basics">
            <div className="a-form-grid">
              <Field label="Product name" required error={showErr('name')} wide>
                <input {...bind('name')} placeholder="e.g. Two-Storey Service Garage" autoFocus={isNew} />
              </Field>
              <Field label="URL" required error={showErr('slug')} hint={`steewheelz.com/product/${form.slug || '…'}`}>
                <div className="a-affix">
                  <span>/product/</span>
                  <input
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      set('slug', slugify(e.target.value))
                    }}
                  />
                </div>
              </Field>
              <Field label="SKU" required error={showErr('sku')} hint="Your internal product code, e.g. SW-GW-005">
                <input {...bind('sku')} style={{ textTransform: 'uppercase' }} />
              </Field>
              <Field label="Short description" hint="One sentence shown on product cards and in search" count={form.short_description.length} max={160} wide>
                <textarea rows={2} {...bind('short_description')} />
              </Field>
            </div>
          </Card>

          <ProductPhotos
            productId={id}
            productName={form.name}
            staged={staged}
            onStage={setStaged}
            onChange={() => listImages(id).then(setImages, () => {})}
          />

          <Card title="Description" description="Tell the story of the build. Leave a blank line between paragraphs.">
            <textarea className="a-textarea-lg" rows={7} {...bind('description')} placeholder="Every pump island, kerb and road marking is cut, painted and placed by hand…" />
          </Card>

          <Card title="Highlights" description="Short selling points shown as a checklist next to the price.">
            <ListEditor
              items={form.highlights}
              onChange={(v) => set('highlights', v)}
              newItem={() => ''}
              addLabel="Add highlight"
              max={6}
              inline
              render={(item, update) => <input value={item} onChange={(e) => update(e.target.value)} placeholder="e.g. Fits standard 1:64 diecast cars" />}
            />
          </Card>

          <Card title="Specifications" description="“Scale”, “Dimensions” and “Lighting” also appear as quick facts at the top of the product page.">
            <datalist id="spec-labels">
              {SPEC_LABELS.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <ListEditor
              items={form.specs}
              onChange={(v) => set('specs', v)}
              newItem={() => ({ label: '', value: '' })}
              addLabel="Add specification"
              inline
              render={(item, update) => (
                <div className="a-spec">
                  <input list="spec-labels" value={item.label} placeholder="Label" onChange={(e) => update({ ...item, label: e.target.value })} />
                  <input value={item.value} placeholder="Value" onChange={(e) => update({ ...item, value: e.target.value })} />
                </div>
              )}
            />
          </Card>

          <Card title="Search engine listing" description="Optional. Leave empty to use the product name and short description.">
            <div className="a-seo-preview">
              <small>steewheelz.com › product › {form.slug || '…'}</small>
              <strong>{form.seo_title || `${form.name || 'Product name'} — Steewheelz`}</strong>
              <p>{form.seo_description || form.short_description || 'Short description…'}</p>
            </div>
            <div className="a-form-grid">
              <Field label="Page title" error={showErr('seo_title')} count={form.seo_title.length} max={70} wide>
                <input {...bind('seo_title')} placeholder={`${form.name || 'Product name'} — Steewheelz`} />
              </Field>
              <Field label="Meta description" error={showErr('seo_description')} count={form.seo_description.length} max={160} wide>
                <textarea rows={2} {...bind('seo_description')} placeholder={form.short_description} />
              </Field>
            </div>
          </Card>

          <details className="a-card a-details">
            <summary>Placeholder artwork</summary>
            <p className="a-muted a-small">Shown only while the product has no photos.</p>
            <div className="a-form-grid">
              <Field label="Scene type">
                <select value={form.art.type ?? 'shop'} onChange={(e) => set('art', { ...form.art, type: e.target.value })}>
                  {ART_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Plaque text">
                <input value={form.art.plaque ?? ''} onChange={(e) => set('art', { ...form.art, plaque: e.target.value.toUpperCase() })} />
              </Field>
              <Field label="Accent colour">
                <input type="color" value={form.art.accent ?? '#f39208'} onChange={(e) => set('art', { ...form.art, accent: e.target.value })} />
              </Field>
            </div>
          </details>
        </div>

        <aside className="a-edit__side">
          <Card title="Status">
            <Switch
              checked={form.is_active}
              onChange={(v) => set('is_active', v)}
              label={form.is_active ? 'Published' : 'Draft'}
              description={form.is_active ? 'Visible on the website' : 'Hidden from the website'}
            />
            <Switch checked={form.featured} onChange={(v) => set('featured', v)} label="Featured" description="Home page hero & favourites" />
            <Switch checked={form.is_new} onChange={(v) => set('is_new', v)} label="New arrival" description="Shown in “New arrivals”" />
          </Card>

          <Card title="Organisation">
            <div className="a-form-grid a-form-grid--one">
              <Field label="Category" required error={showErr('category_id')}>
                <select value={categoryId} onChange={(e) => set('category_id', e.target.value)}>
                  {(cats.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.is_active ? '' : ' (hidden)'}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Availability">
                <select {...bind('availability')}>
                  {AVAILABILITY.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </Field>
              <Field label="Badge" hint="Ribbon on the product card">
                <input list="badges" {...bind('badge')} placeholder="None" />
                <datalist id="badges">
                  {BADGES.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Field>
            </div>
          </Card>

          <Card title="Pricing">
            <div className="a-form-grid a-form-grid--one">
              <Field label="Price" required error={showErr('price')}>
                <div className="a-affix">
                  <span>₹</span>
                  <input type="number" min="0" step="1" inputMode="numeric" {...bind('price')} />
                </div>
              </Field>
              <Field label="Compare-at price" error={showErr('compare_at_price')} hint="Optional “was” price, shown struck through">
                <div className="a-affix">
                  <span>₹</span>
                  <input type="number" min="0" step="1" inputMode="numeric" {...bind('compare_at_price')} />
                </div>
              </Field>
            </div>
          </Card>

          <Card title="Card preview" description={catName}>
            <div className="a-preview" aria-hidden="true" inert="">
              {preview && <ProductCard product={preview} categoryName={catName} />}
            </div>
          </Card>

          {!isNew && (
            <Card title="More actions">
              <div className="a-stack">
                <button type="button" className="a-btn a-btn--ghost a-btn--block" onClick={onDuplicate}>
                  <Copy size={16} /> Duplicate as draft
                </button>
                <button type="button" className="a-btn a-btn--danger-ghost a-btn--block" onClick={onDelete}>
                  <Trash2 size={16} /> Delete product
                </button>
              </div>
            </Card>
          )}
        </aside>
      </div>

      <div className={`a-savebar ${dirty || isNew ? 'is-visible' : ''}`}>
        <span>{isNew ? 'New product — not saved yet' : 'You have unsaved changes'}</span>
        {!isNew && (
          <button type="button" className="a-btn a-btn--ghost-light" onClick={() => (setForm(original), setSubmitted(false))} disabled={saving}>
            Discard
          </button>
        )}
        <button className="a-btn a-btn--primary" disabled={saving}>
          {saving ? <Spinner /> : <Save size={16} />} {isNew ? (form.is_active ? 'Create & publish' : 'Create draft') : 'Save changes'}
        </button>
      </div>

      <UnsavedDialog blocker={blocker} />
    </form>
  )
}
