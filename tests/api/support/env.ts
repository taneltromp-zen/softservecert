// Which Supabase project the API tests talk to, and what they may do there.
//
//   API_SUPABASE_URL       default: VITE_SUPABASE_URL from .env (production)
//   API_ANON_KEY           default: VITE_SUPABASE_PUBLISHABLE_KEY from .env
//   API_SERVICE_ROLE_KEY   only for a local or branch project; turns on the
//                          tests that create users and data
//   API_CRON_SECRET        the vault secret reminders_cron_secret, for the
//                          send-reminders dry-run test (local only)
//
// Production gets only read-only checks: tests that write are skipped there
// whatever keys are set, so test data never lands in the live database.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

function dotenv(): Record<string, string> {
  try {
    const text = readFileSync(fileURLToPath(new URL('../../../.env', import.meta.url)), 'utf8')
    return Object.fromEntries(text.split('\n').filter((l) => /^\w+=/.test(l)).map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i), l.slice(i + 1).trim()]
    }))
  } catch {
    return {}
  }
}

const file = dotenv()
const PRODUCTION_REF = 'qbbkghmpeendwydwqlsf'

export const env = {
  url: (process.env.API_SUPABASE_URL || file.VITE_SUPABASE_URL || '').replace(/\/$/, ''),
  anonKey: process.env.API_ANON_KEY || file.VITE_SUPABASE_PUBLISHABLE_KEY || '',
  serviceKey: process.env.API_SERVICE_ROLE_KEY || '',
  cronSecret: process.env.API_CRON_SECRET || '',
}

export const isProduction = env.url.includes(PRODUCTION_REF)
/** True when tests may create users and rows: a service key on a non-production project. */
export const canWrite = Boolean(env.serviceKey) && !isProduction

if (!env.url || !env.anonKey) {
  throw new Error('API tests need API_SUPABASE_URL and API_ANON_KEY (or VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env).')
}
