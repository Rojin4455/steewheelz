import { supabase } from '../services/supabaseClient'

/**
 * Logs a WhatsApp enquiry click to Supabase (fire-and-forget).
 * Never blocks or breaks the WhatsApp link; no-op without Supabase.
 *
 * @param {{ kind?: 'product'|'general'|'custom', intent?: 'buy'|'question', product?: object }} opts
 */
export function logEnquiry({ kind = 'general', intent, product } = {}) {
  if (!supabase) return
  const isUuid = /^[0-9a-f-]{36}$/i.test(product?.id ?? '')
  supabase
    .from('enquiries')
    .insert({
      kind: product ? 'product' : kind,
      intent: intent ? (intent === 'buy' ? 'buy' : 'question') : null,
      product_id: isUuid ? product.id : null,
      product_name: product?.name ?? null,
      product_sku: product?.sku ?? null,
      page_url: typeof window !== 'undefined' ? window.location.href : null,
    })
    .then(({ error }) => error && console.warn('[enquiry]', error.message))
}
