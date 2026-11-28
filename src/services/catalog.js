/**
 * Catalogue data access layer.
 *
 * Every page/component reads products through these async functions only.
 * Source:
 *   - Supabase, when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set
 *   - otherwise the static data in src/data/ (local dev, previews)
 *
 * The catalogue is small, so it is fetched once per page load and filtered
 * in memory. Admin writes call `invalidateCatalog()` to refetch.
 */
import { products as STATIC_PRODUCTS } from '../data/products'
import { categories as STATIC_CATEGORIES } from '../data/categories'
import { faqs as STATIC_FAQS } from '../data/faqs'
import { placeholderGallery, placeholderImage } from '../lib/placeholderArt'
import { supabase } from './supabaseClient'

/* ---------- row mappers (DB snake_case → UI shape) ---------- */

export function specsToObject(specs) {
  if (!Array.isArray(specs)) return specs ?? {}
  return Object.fromEntries(specs.map(({ label, value }) => [label, value]))
}

function fromProductRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category?.slug ?? null,
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    badge: row.badge ?? undefined,
    featured: row.featured,
    isNew: row.is_new,
    availability: row.availability,
    shortDescription: row.short_description ?? '',
    description: row.description ?? [],
    highlights: row.highlights ?? [],
    specs: specsToObject(row.specs),
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    art: row.art ?? {},
    images: [...(row.images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((img) => ({ src: img.url, alt: img.alt })),
  }
}

function fromCategoryRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline ?? '',
    description: row.description ?? '',
    cover: row.cover_url,
    art: row.art ?? {},
  }
}

/* ---------- normalise (placeholder art when there are no photos) ---------- */

const imageCache = new Map()
function normaliseProduct(raw) {
  let images = raw.images
  if (!images?.length) {
    const key = `${raw.id}:${JSON.stringify(raw.art)}`
    if (!imageCache.has(key)) imageCache.set(key, placeholderGallery(raw.art))
    images = imageCache.get(key)
  }
  return { ...raw, images, cover: images[0].src }
}

function normaliseCategory(raw) {
  return { ...raw, cover: raw.cover ?? placeholderImage(raw.art, 'studio') }
}

/* ---------- loading ---------- */

async function fetchFromSupabase() {
  const [cats, prods] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('position').order('name'),
    supabase
      .from('products')
      .select('*, category:categories!inner(slug, is_active), images:product_images(url, alt, position)')
      .eq('is_active', true)
      .eq('category.is_active', true)
      .order('position')
      .order('created_at'),
  ])
  if (cats.error) throw cats.error
  if (prods.error) throw prods.error
  return {
    categories: cats.data.map(fromCategoryRow),
    products: prods.data.map(fromProductRow),
  }
}

const STALE_MS = 60_000 // refetch after a minute so admin edits show up without a hard reload
let catalogPromise = null
let loadedAt = 0
function loadCatalog() {
  if (catalogPromise && Date.now() - loadedAt > STALE_MS) catalogPromise = null
  if (!catalogPromise) {
    loadedAt = Date.now()
    catalogPromise = (
      supabase
        ? fetchFromSupabase()
        : Promise.resolve({ categories: STATIC_CATEGORIES, products: STATIC_PRODUCTS })
    )
      .then(({ categories, products }) => ({
        categories: categories.map(normaliseCategory),
        products: products.map(normaliseProduct),
      }))
      .catch((err) => {
        catalogPromise = null // allow a retry on next call
        throw err
      })
  }
  return catalogPromise
}

/** Drop the cached catalogue (call after admin writes). */
export function invalidateCatalog() {
  catalogPromise = null
}

/* ---------- public API ---------- */

export async function getProducts({ category, search, sort = 'featured', filter } = {}) {
  const { products } = await loadCatalog()
  let list = [...products]
  if (category) list = list.filter((p) => p.category === category)
  if (filter === 'new') list = list.filter((p) => p.isNew)
  if (filter === 'featured') list = list.filter((p) => p.featured)
  if (search) {
    const q = search.trim().toLowerCase()
    list = list.filter((p) => [p.name, p.shortDescription, p.category, p.sku].join(' ').toLowerCase().includes(q))
  }
  const sorters = {
    featured: (a, b) => Number(b.featured) - Number(a.featured),
    newest: (a, b) => Number(b.isNew) - Number(a.isNew),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  }
  return list.sort(sorters[sort] ?? sorters.featured)
}

export async function getProductBySlug(slug) {
  const { products } = await loadCatalog()
  return products.find((p) => p.slug === slug) ?? null
}

export async function getRelatedProducts(product, limit = 4) {
  const { products } = await loadCatalog()
  const same = products.filter((p) => p.category === product.category && p.id !== product.id)
  const others = products.filter((p) => p.category !== product.category && p.featured)
  return [...same, ...others].slice(0, limit)
}

export async function getCategories() {
  const { categories, products } = await loadCatalog()
  return categories.map((c) => ({ ...c, count: products.filter((p) => p.category === c.slug).length }))
}

export async function getCategoryBySlug(slug) {
  const { categories } = await loadCatalog()
  return categories.find((c) => c.slug === slug) ?? null
}

export async function getFaqs() {
  if (!supabase) return STATIC_FAQS
  const { data, error } = await supabase
    .from('faqs')
    .select('id, question, answer')
    .eq('is_published', true)
    .order('position')
    .order('created_at')
  if (error) throw error
  return data
}
