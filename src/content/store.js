/**
 * Site content store.
 *
 * - Starts from the code defaults (plus the last copy cached in localStorage,
 *   so returning visitors never see old text flash).
 * - Fetches all `site_content` rows once per page load and notifies subscribers.
 * - `useContent(key)` returns defaults merged with saved values.
 */
import { useSyncExternalStore } from 'react'
import { supabase } from '../services/supabaseClient'
import { CONTENT_KEYS, mergeContent } from './schema'

const CACHE_KEY = 'sw_content_v1'

let saved = readCache() // { [key]: data }
let merged = buildMerged(saved)
const listeners = new Set()

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {}
  } catch {
    return {}
  }
}

function buildMerged(rows) {
  return Object.fromEntries(CONTENT_KEYS.map((k) => [k, mergeContent(k, rows[k])]))
}

function emit() {
  listeners.forEach((l) => l())
}

/** Replace saved content (from DB or after an admin save). */
export function setSavedContent(rows) {
  saved = rows
  merged = buildMerged(saved)
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(saved))
  } catch {
    /* storage full / private mode — fine */
  }
  emit()
}

/** Update one section locally (admin save → instant preview everywhere). */
export function setSavedSection(key, data) {
  setSavedContent({ ...saved, [key]: data })
}

export async function refreshContent() {
  if (!supabase) return
  const { data, error } = await supabase.from('site_content').select('key, data')
  if (error) {
    console.warn('[content]', error.message)
    return
  }
  setSavedContent(Object.fromEntries(data.map((r) => [r.key, r.data])))
}

/** Non-React read (e.g. building WhatsApp links). */
export function getContent(key) {
  return merged[key]
}

function subscribe(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useContent(key) {
  return useSyncExternalStore(
    subscribe,
    () => merged[key],
    () => merged[key],
  )
}

// kick off the fetch as soon as the app loads
if (typeof window !== 'undefined') refreshContent()
