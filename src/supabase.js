import { createClient } from '@supabase/supabase-js'

// Publishable values only. Set them in Vercel (and .env.local for `npm run dev`).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = url && key ? createClient(url, key) : null
