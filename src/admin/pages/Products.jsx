import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownUp, Copy, Eye, EyeOff, GripVertical, ImageOff, MoreHorizontal, Package, Pencil, Plus, Star, StarOff, Trash2 } from 'lucide-react'
import {
  bulkUpdateProducts,
  deleteProducts,
  duplicateProduct,
  listCategories,
  listProducts,
  reorder,
} from '../../services/admin'
import { inr, useConfirm, useDragSort, useLoad, useToast } from '../lib'
import { Badge, BulkBar, Card, EmptyState, ErrorBanner, PageHeader, Pagination, SearchInput, Segmented, TableSkeleton, Toggle } from '../ui/Kit'

const PAGE_SIZE = 15
const SORTS = {
  position: { label: 'Display order', fn: (a, b) => a.position - b.position },
  updated: { label: 'Recently updated', fn: (a, b) => new Date(b.updated_at) - new Date(a.updated_at) },
  name: { label: 'Name A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
  'price-asc': { label: 'Price: low → high', fn: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high → low', fn: (a, b) => b.price - a.price },
}

export default function Products() {
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload, setData } = useLoad(listProducts)
  const cats = useLoad(listCategories)
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null)

  const q = params.get('q') ?? ''
  const status = params.get('filter') ?? 'all'
  const category = params.get('category') ?? ''
  const sort = params.get('sort') ?? 'position'
  const page = Number(params.get('page') ?? 1)

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    if (v && v !== 'all' && !(k === 'sort' && v === 'position') && !(k === 'page' && v === 1)) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const all = useMemo(() => data ?? [], [data])
  const counts = useMemo(
    () => ({
      all: all.length,
      published: all.filter((p) => p.is_active).length,
      draft: all.filter((p) => !p.is_active).length,
      featured: all.filter((p) => p.featured).length,
    }),
    [all],
  )

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return all
      .filter((p) => (status === 'published' ? p.is_active : status === 'draft' ? !p.is_active : status === 'featured' ? p.featured : true))
      .filter((p) => !category || p.category_id === category)
      .filter((p) => !s || `${p.name} ${p.sku} ${p.slug} ${p.category?.name}`.toLowerCase().includes(s))
      .sort(SORTS[sort]?.fn ?? SORTS.position.fn)
  }, [all, q, status, category, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const canDrag = sort === 'position' && !q && status === 'all' && !category && pages === 1

  const drag = useDragSort(
    rows,
    async (next) => {
      const prev = data
      setData(next.map((p, i) => ({ ...p, position: i })))
      try {
        await reorder('products', next.map((p) => p.id))
        toast('Display order saved')
      } catch (err) {
        setData(prev)
        toast(err.message, 'error')
      }
    },
    { disabled: !canDrag },
  )

  /* ---------- actions ---------- */

  async function patch(ids, values, message) {
    const prev = data
    setData((d) => d.map((p) => (ids.includes(p.id) ? { ...p, ...values } : p)))
    try {
      await bulkUpdateProducts(ids, values)
      toast(message)
    } catch (err) {
      setData(prev)
      toast(err.message, 'error')
    }
  }

  async function remove(ids) {
    const names = all.filter((p) => ids.includes(p.id)).map((p) => p.name)
    const ok = await confirm({
      title: ids.length === 1 ? `Delete “${names[0]}”?` : `Delete ${ids.length} products?`,
      body: 'Their photos will be removed too. This cannot be undone — to hide a product temporarily, switch it to Draft instead.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteProducts(ids)
      setSelected(new Set())
      toast(ids.length === 1 ? 'Product deleted' : `${ids.length} products deleted`)
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  async function duplicate(p) {
    try {
      const copy = await duplicateProduct(p.id)
      toast(`Duplicated as a draft — “${copy.name}”`)
      navigate(`/admin/products/${copy.id}`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const ids = [...selected]
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id))
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s)
      rows.forEach((r) => (allOnPage ? n.delete(r.id) : n.add(r.id)))
      return n
    })
  const toggleOne = (id) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Everything listed in the shop. Drafts are hidden from the website."
        actions={
          <Link to="/admin/products/new" className="a-btn a-btn--primary">
            <Plus size={16} /> Add product
          </Link>
        }
      />
      <ErrorBanner error={error} onRetry={reload} />

      <Card pad={false}>
        <div className="a-toolbar">
          <Segmented
            value={status}
            onChange={(v) => setParam('filter', v)}
            options={[
              { value: 'all', label: 'All', count: counts.all },
              { value: 'published', label: 'Published', count: counts.published },
              { value: 'draft', label: 'Drafts', count: counts.draft },
              { value: 'featured', label: 'Featured', count: counts.featured },
            ]}
          />
          <div className="a-toolbar__right">
            <SearchInput value={q} onChange={(v) => setParam('q', v)} placeholder="Search name, SKU…" />
            <select value={category} onChange={(e) => setParam('category', e.target.value)} aria-label="Filter by category">
              <option value="">All categories</option>
              {(cats.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="a-select-icon" title="Sort">
              <ArrowDownUp size={15} />
              <select value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort">
                {Object.entries(SORTS).map(([k, s]) => (
                  <option key={k} value={k}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : !filtered.length ? (
          all.length ? (
            <EmptyState icon={Package} title="No products match" action={<button className="a-btn a-btn--ghost" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}>
              Try a different search or filter.
            </EmptyState>
          ) : (
            <EmptyState icon={Package} title="No products yet" action={<Link to="/admin/products/new" className="a-btn a-btn--primary"><Plus size={16} /> Add your first product</Link>} />
          )
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th className="a-col-check">
                    <input type="checkbox" checked={allOnPage} onChange={toggleAll} aria-label="Select all on page" />
                  </th>
                  {canDrag && <th className="a-col-drag" aria-label="Reorder" />}
                  <th>Product</th>
                  <th>Category</th>
                  <th className="a-num">Price</th>
                  <th>Stock</th>
                  <th className="a-center">Featured</th>
                  <th className="a-center">Published</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => (
                  <tr
                    key={p.id}
                    {...drag.props(p, i)}
                    className={`${drag.cls(i)} ${p.is_active ? '' : 'is-muted'} ${selected.has(p.id) ? 'is-selected' : ''}`}
                    onClick={() => navigate(`/admin/products/${p.id}`)}
                  >
                    <td className="a-col-check" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} aria-label={`Select ${p.name}`} />
                    </td>
                    {canDrag && (
                      <td className="a-col-drag" title="Drag to reorder">
                        <GripVertical size={16} />
                      </td>
                    )}
                    <td>
                      <div className="a-prod">
                        <span className="a-thumb">{p.thumb ? <img src={p.thumb} alt="" loading="lazy" /> : <ImageOff size={16} />}</span>
                        <span>
                          <strong>{p.name}</strong>
                          <small>
                            {p.sku}
                            {p.badge && <Badge tone="sun">{p.badge}</Badge>}
                            {!p.image_count && <Badge tone="warn">No photos</Badge>}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>{p.category?.name}</td>
                    <td className="a-num">
                      {inr(p.price)}
                      {p.compare_at_price && <s className="a-strike">{inr(p.compare_at_price)}</s>}
                    </td>
                    <td>
                      <Badge tone={p.availability === 'In stock' ? 'good' : p.availability === 'Sold out' ? 'bad' : 'info'}>{p.availability}</Badge>
                    </td>
                    <td className="a-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        className={`a-star ${p.featured ? 'is-on' : ''}`}
                        onClick={() => patch([p.id], { featured: !p.featured }, p.featured ? 'Removed from featured' : 'Marked as featured')}
                        aria-label={p.featured ? 'Unfeature' : 'Feature'}
                        title={p.featured ? 'Featured — click to remove' : 'Feature on home page'}
                      >
                        <Star size={17} />
                      </button>
                    </td>
                    <td className="a-center" onClick={(e) => e.stopPropagation()}>
                      <Toggle
                        checked={p.is_active}
                        label={p.is_active ? 'Published — click to move to drafts' : 'Draft — click to publish'}
                        onChange={(v) => patch([p.id], { is_active: v }, v ? 'Published' : 'Moved to drafts')}
                      />
                    </td>
                    <td className="a-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="a-icon-btn" onClick={() => setMenu(menu === p.id ? null : p.id)} aria-label="More actions" aria-haspopup="menu">
                        <MoreHorizontal size={18} />
                      </button>
                      {menu === p.id && (
                        <div className="a-menu a-menu--row" role="menu" onMouseLeave={() => setMenu(null)}>
                          <Link to={`/admin/products/${p.id}`} role="menuitem">
                            <Pencil size={15} /> Edit
                          </Link>
                          <a href={`/product/${p.slug}`} target="_blank" rel="noopener noreferrer" role="menuitem">
                            <Eye size={15} /> View on site
                          </a>
                          <button role="menuitem" onClick={() => (setMenu(null), duplicate(p))}>
                            <Copy size={15} /> Duplicate
                          </button>
                          <button role="menuitem" className="is-danger" onClick={() => (setMenu(null), remove([p.id]))}>
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="a-table-foot">
          {canDrag ? (
            <small className="a-muted">Drag rows to change the order products appear in the shop.</small>
          ) : (
            <small className="a-muted">
              {sort === 'position' ? 'Clear search & filters to drag-reorder.' : 'Switch sort to “Display order” to drag-reorder.'}
            </small>
          )}
          <Pagination page={safePage} pageSize={PAGE_SIZE} total={filtered.length} onPage={(n) => setParam('page', n)} />
        </div>
      </Card>

      <BulkBar count={ids.length} onClear={() => setSelected(new Set())}>
        <button className="a-btn a-btn--sm a-btn--ghost-light" onClick={() => patch(ids, { is_active: true }, `${ids.length} published`)}>
          <Eye size={15} /> Publish
        </button>
        <button className="a-btn a-btn--sm a-btn--ghost-light" onClick={() => patch(ids, { is_active: false }, `${ids.length} moved to drafts`)}>
          <EyeOff size={15} /> Unpublish
        </button>
        <button className="a-btn a-btn--sm a-btn--ghost-light" onClick={() => patch(ids, { featured: true }, `${ids.length} featured`)}>
          <Star size={15} /> Feature
        </button>
        <button className="a-btn a-btn--sm a-btn--ghost-light" onClick={() => patch(ids, { featured: false }, `${ids.length} unfeatured`)}>
          <StarOff size={15} /> Unfeature
        </button>
        <button className="a-btn a-btn--sm a-btn--danger" onClick={() => remove(ids)}>
          <Trash2 size={15} /> Delete
        </button>
      </BulkBar>
    </>
  )
}
