import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigured = Boolean(url && key)

export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'missing-publishable-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

/** Turns a Supabase/PostgREST error into a sentence a person can act on. */
export function describeError(error: unknown): string {
  if (!error) return 'Something went wrong.'
  const e = error as { code?: string; message?: string }
  if (e.code === '42501') {
    return 'The database refused access to this table. Grant the authenticated role access (see supabase/grants.sql).'
  }
  if (e.code === '23503') return 'This record is still linked to other records.'
  if (e.message?.toLowerCase().includes('failed to fetch')) return 'Could not reach Supabase. Check your connection and try again.'
  return e.message || 'Something went wrong.'
}
