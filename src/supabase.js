import { createClient } from '@supabase/supabase-js'

// Publishable values only. Set them in Vercel (and .env.local for `npm run dev`).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// The email link must not already contain a #. Supabase adds #access_token
// itself, and a second hash (from #generator) makes the session unreadable.
// Repair an old link that landed as #generator#access_token=...
if (typeof window !== 'undefined' && window.location.hash.includes('access_token=')) {
  const tokens = window.location.hash.slice(window.location.hash.indexOf('access_token='))
  const params = new URLSearchParams(tokens)
  if (params.get('access_token') && params.get('refresh_token')) {
    window.__sscFromEmail = true
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${tokens}`)
  }
}

export const supabase = url && key
  ? createClient(url, key, {
      auth: { persistSession: typeof window !== 'undefined', autoRefreshToken: typeof window !== 'undefined' },
      realtime: { transport: typeof window !== 'undefined' ? undefined : class NoopWS {} },
    })
  : null
