import { PostgrestClient } from '@supabase/postgrest-js'

/**
 * Public (storefront) database client.
 *
 * The storefront only reads catalogue/content rows and logs enquiries, so it
 * uses the lightweight PostgREST client (~25 KB) instead of the full
 * supabase-js bundle. The admin panel — code-split — uses the full client
 * with auth and storage (see ./supabaseAdmin.js).
 *
 * Created only when both env vars are set; without them the site runs on
 * the static data in src/data/ and src/content/schema.js.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, '')
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY)

export const supabase = isSupabaseEnabled
  ? new PostgrestClient(`${SUPABASE_URL}/rest/v1`, { headers: { apikey: SUPABASE_KEY } })
  : null

export const IMAGE_BUCKET = 'product-images'
