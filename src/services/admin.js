/**
 * Admin data service — auth + CRUD for the /admin panel.
 * Every write is enforced server-side by row-level security (public.is_admin()).
 */
import { IMAGE_BUCKET } from './supabaseClient'
import { supabaseAdmin as supabase } from './supabaseAdmin'
import { invalidateCatalog } from './catalog'
import { setSavedSection } from '../content/store'

function db() {
  if (!supabase) throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  return supabase
}

/** Turn Postgres/PostgREST errors into messages a shop owner can act on. */
export function friendlyError(err) {
  if (!err) return null
  const msg = err.message ?? String(err)
  const detail = `${err.details ?? ''} ${msg}`
  if (err.code === '23505') {
    if (/slug/.test(detail)) return 'That URL slug is already in use. Choose a different one.'
    if (/sku/.test(detail)) return 'That SKU is already used by another product.'
    return 'This would create a duplicate entry.'
  }
  if (err.code === '23503') return 'This item is still in use elsewhere (e.g. a category that still has products).'
  if (err.code === '23514') return 'One of the values is not allowed. Check the highlighted fields.'
  if (err.code === '42501' || /row-level security/i.test(msg)) return 'Your account does not have permission to do that.'
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Network error — check your connection and try again.'
  if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password.'
  return msg
}

function unwrap({ data, error, count }) {
  if (error) throw Object.assign(new Error(friendlyError(error)), { cause: error, code: error.code })
  return count !== undefined && count !== null ? { data, count } : data
}

/** Run a catalogue write and drop the storefront cache. */
async function write(promise) {
  const data = unwrap(await promise)
  invalidateCatalog()
  return data
}

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]))

/* ================================================================= auth */

export async function getSession() {
  return unwrap(await db().auth.getSession()).session
}

export function onAuthChange(cb) {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session))
  return () => data.subscription.unsubscribe()
}

export async function signIn(email, password) {
  return unwrap(await db().auth.signInWithPassword({ email, password }))
}

export async function signOut() {
  unwrap(await db().auth.signOut())
}

export async function sendPasswordReset(email) {
  unwrap(await db().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin` }))
}

export async function updatePassword(password) {
  unwrap(await db().auth.updateUser({ password }))
}

export async function isAdmin(userId) {
  const rows = unwrap(await db().from('admins').select('user_id').eq('user_id', userId))
  return rows.length > 0
}

/* ================================================================= dashboard */

export async function getDashboard() {
  const since = new Date(Date.now() - 30 * 864e5).toISOString()
  const head = (table) => db().from(table).select('*', { count: 'exact', head: true })
  const [published, drafts, featured, categories, faqs, newEnq, monthEnq, recentEnq, activity, noPhotos] = await Promise.all([
    head('products').eq('is_active', true),
    head('products').eq('is_active', false),
    head('products').eq('featured', true).eq('is_active', true),
    head('categories'),
    head('faqs').eq('is_published', true),
    head('enquiries').eq('status', 'new'),
    db().from('enquiries').select('created_at, product_name, kind').gte('created_at', since).limit(5000),
    db().from('enquiries').select('*').order('created_at', { ascending: false }).limit(6),
    db().from('activity_log').select('*').order('created_at', { ascending: false }).limit(8),
    db().from('products').select('id, name, images:product_images(id)').eq('is_active', true),
  ])
  for (const r of [published, drafts, featured, categories, faqs, newEnq, monthEnq, recentEnq, activity, noPhotos]) unwrap(r)

  // enquiries per day (last 30 days) + top products
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 864e5)
    return d.toISOString().slice(0, 10)
  })
  const perDay = Object.fromEntries(days.map((d) => [d, 0]))
  const perProduct = {}
  for (const e of monthEnq.data) {
    const d = e.created_at.slice(0, 10)
    if (d in perDay) perDay[d]++
    if (e.product_name) perProduct[e.product_name] = (perProduct[e.product_name] ?? 0) + 1
  }

  return {
    counts: {
      published: published.count,
      drafts: drafts.count,
      featured: featured.count,
      categories: categories.count,
      faqs: faqs.count,
      newEnquiries: newEnq.count,
      monthEnquiries: monthEnq.data.length,
    },
    enquiriesByDay: days.map((d) => ({ date: d, count: perDay[d] })),
    topProducts: Object.entries(perProduct)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count })),
    recentEnquiries: recentEnq.data,
    activity: activity.data,
    missingPhotos: noPhotos.data.filter((p) => !p.images.length).map((p) => ({ id: p.id, name: p.name })),
  }
}

/* ================================================================= global search */

export async function globalSearch(term) {
  const q = term.trim().replace(/[%,()]/g, ' ')
  if (q.length < 2) return []
  const like = `%${q}%`
  const [products, categories, faqs, enquiries] = await Promise.all([
    db().from('products').select('id, name, sku, is_active').or(`name.ilike.${like},sku.ilike.${like},slug.ilike.${like}`).limit(6),
    db().from('categories').select('id, name, slug').or(`name.ilike.${like},slug.ilike.${like}`).limit(4),
    db().from('faqs').select('id, question').ilike('question', like).limit(4),
    db().from('enquiries').select('id, product_name, kind, created_at').ilike('product_name', like).order('created_at', { ascending: false }).limit(4),
  ])
  return [
    ...unwrap(products).map((p) => ({ type: 'Product', id: p.id, title: p.name, sub: `${p.sku}${p.is_active ? '' : ' · Draft'}`, to: `/admin/products/${p.id}` })),
    ...unwrap(categories).map((c) => ({ type: 'Category', id: c.id, title: c.name, sub: `/shop/${c.slug}`, to: `/admin/categories?edit=${c.id}` })),
    ...unwrap(faqs).map((f) => ({ type: 'FAQ', id: f.id, title: f.question, to: `/admin/faqs?edit=${f.id}` })),
    ...unwrap(enquiries).map((e) => ({ type: 'Enquiry', id: e.id, title: e.product_name, sub: new Date(e.created_at).toLocaleDateString('en-IN'), to: `/admin/enquiries?q=${encodeURIComponent(e.product_name)}` })),
  ]
}

/* ================================================================= categories */

export async function listCategories() {
  return unwrap(await db().from('categories').select('*, products(count)').order('position').order('name')).map((c) => ({
    ...c,
    product_count: c.products?.[0]?.count ?? 0,
  }))
}

const CATEGORY_FIELDS = ['slug', 'name', 'tagline', 'description', 'cover_url', 'art', 'position', 'is_active']

export async function saveCategory(values, id) {
  const row = pick(values, CATEGORY_FIELDS)
  return write(
    id
      ? db().from('categories').update(row).eq('id', id).select().single()
      : db().from('categories').insert(row).select().single(),
  )
}

export async function deleteCategory(id) {
  return write(db().from('categories').delete().eq('id', id))
}

export async function reorder(table, ids) {
  const results = await Promise.all(ids.map((id, position) => db().from(table).update({ position }).eq('id', id)))
  results.forEach(unwrap)
  invalidateCatalog()
}

/* ================================================================= products */

export async function listProducts() {
  return unwrap(
    await db()
      .from('products')
      .select(
        'id, slug, sku, name, price, compare_at_price, availability, is_active, featured, is_new, badge, position, updated_at, category_id, category:categories(id, name), images:product_images(url, position)',
      )
      .order('position')
      .order('created_at'),
  ).map((p) => ({ ...p, thumb: [...(p.images ?? [])].sort((a, b) => a.position - b.position)[0]?.url ?? null, image_count: p.images?.length ?? 0 }))
}

export async function getProduct(id) {
  return unwrap(await db().from('products').select('*, images:product_images(*)').eq('id', id).single())
}

const PRODUCT_FIELDS = [
  'slug', 'sku', 'name', 'category_id', 'price', 'compare_at_price', 'badge', 'featured', 'is_new', 'availability',
  'short_description', 'description', 'highlights', 'specs', 'art', 'position', 'is_active', 'seo_title', 'seo_description',
]

export async function saveProduct(values, id) {
  const row = pick(values, PRODUCT_FIELDS)
  if (!id && row.position === undefined) {
    // new products go to the end of the list
    const last = unwrap(await db().from('products').select('position').order('position', { ascending: false }).limit(1))
    row.position = (last[0]?.position ?? -1) + 1
  }
  return write(
    id
      ? db().from('products').update(row).eq('id', id).select().single()
      : db().from('products').insert(row).select().single(),
  )
}

/** Is `value` free for `column` (slug/sku), ignoring the row being edited? */
export async function isAvailable(table, column, value, exceptId) {
  if (!value) return true
  let q = db().from(table).select('id').eq(column, value).limit(1)
  if (exceptId) q = q.neq('id', exceptId)
  return unwrap(await q).length === 0
}

export async function bulkUpdateProducts(ids, values) {
  return write(db().from('products').update(pick(values, ['is_active', 'featured', 'is_new', 'availability', 'category_id'])).in('id', ids))
}

export async function deleteProducts(ids) {
  const imgs = unwrap(await db().from('product_images').select('storage_path').in('product_id', ids))
  const paths = imgs.map((i) => i.storage_path).filter(Boolean)
  if (paths.length) unwrap(await db().storage.from(IMAGE_BUCKET).remove(paths))
  return write(db().from('products').delete().in('id', ids))
}

/** Copy a product (as a draft) including its photo rows. Storage files are shared, not copied. */
export async function duplicateProduct(id) {
  const src = await getProduct(id)
  let n = 2
  let slug = `${src.slug}-copy`
  while (!(await isAvailable('products', 'slug', slug))) slug = `${src.slug}-copy-${n++}`
  let sku = `${src.sku}-COPY`
  n = 2
  while (!(await isAvailable('products', 'sku', sku))) sku = `${src.sku}-COPY-${n++}`
  const copy = await saveProduct({ ...src, name: `${src.name} (copy)`, slug, sku, is_active: false, featured: false })
  if (src.images?.length) {
    // photos are referenced by URL; storage_path stays null so deleting the copy never removes the original's files
    unwrap(
      await db()
        .from('product_images')
        .insert(src.images.map((img) => ({ product_id: copy.id, url: img.url, alt: img.alt, position: img.position }))),
    )
  }
  return copy
}

/* ================================================================= images */

export async function listImages(productId) {
  return unwrap(await db().from('product_images').select('*').eq('product_id', productId).order('position'))
}

/** Upload a file to Storage under `folder/`, returning { path, url }. */
export async function uploadFile(folder, file) {
  const ext = file.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  unwrap(await db().storage.from(IMAGE_BUCKET).upload(path, file, { cacheControl: '31536000', contentType: file.type }))
  return { path, url: db().storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl }
}

/** Storage path for a public URL in our bucket (null for site-hosted / external URLs). */
export function pathFromPublicUrl(url) {
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`
  const i = url?.indexOf(marker) ?? -1
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}

export async function removeFile(path) {
  if (path) unwrap(await db().storage.from(IMAGE_BUCKET).remove([path]))
}

export async function addImage(productId, file, { alt = '', position = 0 } = {}) {
  const { path, url } = await uploadFile(productId, file)
  try {
    return await write(db().from('product_images').insert({ product_id: productId, url, storage_path: path, alt, position }).select().single())
  } catch (err) {
    await removeFile(path) // don't leave orphans
    throw err
  }
}

/** Swap the file behind an existing photo, keeping its position and alt text. */
export async function replaceImage(image, file) {
  const { path, url } = await uploadFile(image.product_id, file)
  try {
    await write(db().from('product_images').update({ url, storage_path: path }).eq('id', image.id))
  } catch (err) {
    await removeFile(path)
    throw err
  }
  await removeFile(image.storage_path).catch(() => {})
}

export async function updateImage(id, values) {
  return write(db().from('product_images').update(pick(values, ['alt'])).eq('id', id))
}

export async function reorderImages(ids) {
  return reorder('product_images', ids)
}

export async function deleteImage(image) {
  await write(db().from('product_images').delete().eq('id', image.id))
  // only remove the file if no other row (e.g. a duplicated product) still uses it
  if (image.storage_path) {
    const others = unwrap(await db().from('product_images').select('id').eq('url', image.url).limit(1))
    if (!others.length) await removeFile(image.storage_path)
  }
}

/* ================================================================= FAQs */

export async function listFaqs() {
  return unwrap(await db().from('faqs').select('*').order('position').order('created_at'))
}

export async function saveFaq(values, id) {
  const row = pick(values, ['question', 'answer', 'is_published', 'position'])
  if (!id && row.position === undefined) {
    const last = unwrap(await db().from('faqs').select('position').order('position', { ascending: false }).limit(1))
    row.position = (last[0]?.position ?? -1) + 1
  }
  return unwrap(await (id ? db().from('faqs').update(row).eq('id', id) : db().from('faqs').insert(row)).select().single())
}

export async function deleteFaq(id) {
  return unwrap(await db().from('faqs').delete().eq('id', id))
}

/* ================================================================= site content */

export async function getContentRows() {
  return unwrap(await db().from('site_content').select('*'))
}

export async function saveContent(key, data) {
  const session = await getSession()
  const row = unwrap(
    await db()
      .from('site_content')
      .upsert({ key, data, updated_by: session?.user.id ?? null })
      .select()
      .single(),
  )
  setSavedSection(key, data) // update this tab's storefront copy immediately
  return row
}

/* ================================================================= enquiries */

export async function listEnquiries({ status, kind, q, page = 1, pageSize = 25 } = {}) {
  let query = db()
    .from('enquiries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)
  if (status) query = query.eq('status', status)
  if (kind) query = query.eq('kind', kind)
  if (q) query = query.or(`product_name.ilike.%${q.replace(/[%,()]/g, ' ')}%,product_sku.ilike.%${q.replace(/[%,()]/g, ' ')}%,notes.ilike.%${q.replace(/[%,()]/g, ' ')}%`)
  return unwrap(await query)
}

export async function updateEnquiries(ids, values) {
  return unwrap(await db().from('enquiries').update(pick(values, ['status', 'notes'])).in('id', ids))
}

export async function deleteEnquiries(ids) {
  return unwrap(await db().from('enquiries').delete().in('id', ids))
}

/* ================================================================= activity */

export async function listActivity({ page = 1, pageSize = 30 } = {}) {
  return unwrap(
    await db()
      .from('activity_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1),
  )
}
