import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseEnabled } from './supabaseClient'

/** Full Supabase client (auth + storage) — imported only by the admin panel. */
export const supabaseAdmin = isSupabaseEnabled ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
