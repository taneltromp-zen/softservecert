// In-memory stand-in for the Supabase project, answered at the network layer.
// The real production build and the real supabase-js client run in the browser;
// every request to *.supabase.co is caught here, so E2E tests never touch the
// production database and can seed exactly the records they need.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page, Route, Request } from '@playwright/test'

function envUrl(): string {
  if (process.env.VITE_SUPABASE_URL) return process.env.VITE_SUPABASE_URL
  try {
    const env = readFileSync(fileURLToPath(new URL('../../../.env', import.meta.url)), 'utf8')
    return /^VITE_SUPABASE_URL=(.+)$/m.exec(env)?.[1].trim() || ''
  } catch {
    return ''
  }
}

export const SUPABASE_URL = envUrl()
const ref = SUPABASE_URL ? new URL(SUPABASE_URL).hostname.split('.')[0] : 'local'
export const STORAGE_KEY = `sb-${ref}-auth-token`

export type Cert = { number: string; code: string; lang: string; fields: Record<string, unknown>; created_at: string; owner_id?: string }
export type Client = { owner_id: string; client: string; location: string; email: string; phone: string; auto_remind: boolean; updated_at?: string }
export type Reminder = { machine_key: string; due: string; channel: string; sent_at: string }
export type Upload = Record<string, unknown> & { id: string; file_path: string }
export type Call = { method: string; path: string; query: Record<string, string>; body: unknown }

export const TEST_USER = { id: '0b3c8d2e-1f4a-4c5b-9d6e-7f8a9b0c1d2e', email: 'tech@example.test' }

const b64url = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')

// A session supabase-js accepts from storage without asking the server.
export function fakeSession(user = TEST_USER) {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600
  const access_token = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp })}.e2e`
  return {
    access_token,
    token_type: 'bearer',
    expires_in: 24 * 3600,
    expires_at: exp,
    refresh_token: 'e2e-refresh',
    user: {
      id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email,
      app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {},
      created_at: '2026-01-01T00:00:00Z',
    },
  }
}

export class FakeSupabase {
  certificates: Cert[] = []
  clients: Client[] = []
  reminders: Reminder[] = []
  uploads: Upload[] = []
  files = new Map<string, number>() // storage path -> size
  qrImages = new Map<string, Buffer>() // certificate-qr path -> the PNG the app uploaded
  /** Paid according to the server; the session stored in the browser still says unpaid. */
  paid = false
  /** True: the link in the sign-in email was already used. */
  linkExpired = false
  /** True: signing up again with an address that has an account, while email confirmation is required. */
  accountExists = false
  /** False: signed up with a password and has not opened an email link yet. */
  confirmed = true
  /** Form steps the app counted, in order. */
  formSteps: { p_step: string; p_phone: boolean }[] = []
  calls: Call[] = []
  unhandled: string[] = []
  /** Set to make one table answer with an error (e.g. to test error states). */
  failing = new Set<string>()
  private seq = 1

  constructor(public user = TEST_USER) {}

  /** Seeds an issued certificate for the signed-in technician. */
  addCertificate(fields: Record<string, unknown>, extra: Partial<Cert> = {}) {
    const n = this.seq++
    const cert: Cert = {
      number: `SSC-2026-${String(n).padStart(4, '0')}`,
      code: `CODE${String(n).padStart(4, '0')}`,
      lang: 'en',
      fields: { template: 'standard', ...fields },
      created_at: new Date(Date.UTC(2026, 0, n)).toISOString(),
      owner_id: this.user.id,
      ...extra,
    }
    this.certificates.push(cert)
    return cert
  }

  /** Requests the app made, filtered by method and path prefix. */
  requests(method: string, pathStart: string) {
    return this.calls.filter((c) => c.method === method && c.path.startsWith(pathStart))
  }

  async install(page: Page, { signedIn = false } = {}) {
    if (signedIn) {
      await page.addInitScript(([key, value]) => {
        // Only on the first load of a test: sign-out must stick after a reload.
        if (!sessionStorage.getItem('e2e-seeded')) {
          localStorage.setItem(key, value)
          sessionStorage.setItem('e2e-seeded', '1')
        }
      }, [STORAGE_KEY, JSON.stringify(fakeSession(this.user))])
    }
    await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => this.handle(route))
  }

  private async handle(route: Route) {
    const req = route.request()
    const url = new URL(req.url())
    const query = Object.fromEntries(url.searchParams)
    const body = parseBody(req)
    this.calls.push({ method: req.method(), path: url.pathname, query, body })
    const json = (status: number, data: unknown, headers: Record<string, string> = {}) =>
      route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...headers }, body: data === undefined ? '' : JSON.stringify(data) })

    if (req.method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    }

    const p = url.pathname
    // Auth
    if (p === '/auth/v1/otp') return json(200, {})
    if (p === '/auth/v1/verify') {
      return this.linkExpired ? json(403, { code: 403, error_code: 'otp_expired', msg: 'Email link is invalid or has expired' }) : json(200, fakeSession(this.user))
    }
    if (p === '/auth/v1/signup') {
      // Supabase hides an existing account behind a normal-looking answer without a session.
      if (this.accountExists) return json(200, { ...fakeSession(this.user).user, identities: [] })
      // Accept any email/password for tests; return a session.
      return json(200, fakeSession(this.user))
    }
    if (p === '/auth/v1/token' && query.grant_type === 'password') {
      return json(200, fakeSession(this.user))
    }
    if (p === '/auth/v1/authorize') {
      // Google OAuth: redirect back with a fake code (the app will exchange it).
      const redirect = query.redirect_to || '/'
      return route.fulfill({ status: 302, headers: { location: redirect + '#access_token=e2e&refresh_token=e2e' } })
    }
    if (p === '/auth/v1/logout') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } })
    if (p === '/auth/v1/user') {
      const { user } = fakeSession(this.user)
      return json(200, { ...user, app_metadata: { ...user.app_metadata, paid: this.paid } })
    }

    // RPC
    if (p === '/rest/v1/rpc/verify_certificate') {
      const { p_number, p_code } = (body || {}) as { p_number?: string; p_code?: string }
      const hit = this.certificates.find((c) => c.number === String(p_number).trim().toUpperCase() && c.code === String(p_code).trim().toUpperCase())
      return json(200, hit ? [{ number: hit.number, lang: hit.lang, fields: hit.fields, created_at: hit.created_at }] : [])
    }

    if (p === '/rest/v1/rpc/confirm_my_email') return json(200, this.confirmed)

    if (p === '/rest/v1/rpc/count_form_step') {
      this.formSteps.push(body as { p_step: string; p_phone: boolean })
      return json(204, undefined)
    }

    // Tables
    const table = /^\/rest\/v1\/(\w+)$/.exec(p)?.[1]
    if (table) {
      if (this.failing.has(table)) return json(500, { code: 'XX000', message: 'e2e: forced failure' })
      const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object')
      const rows = this.rowsOf(table)
      if (!rows) return this.miss(route, req)
      if (req.method() === 'GET' || req.method() === 'HEAD') {
        const prefer = req.headers()['prefer'] || ''
        const wantCount = prefer.includes('count=exact')
        if (wantCount && req.method() === 'HEAD') {
          return route.fulfill({
            status: 200,
            headers: {
              'access-control-allow-origin': '*',
              // Without this the browser hides the count from the app, as real Supabase does not.
              'access-control-expose-headers': 'content-range',
              'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}`,
            },
          })
        }
        return json(200, rows, wantCount ? { 'access-control-expose-headers': 'content-range', 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` } : {})
      }
      if (req.method() === 'POST') {
        if (table === 'certificates' && !this.confirmed) return json(400, { code: 'P0001', message: 'Email not confirmed. Open the link we sent before issuing a certificate.' })
        const items = (Array.isArray(body) ? body : [body]) as Record<string, unknown>[]
        const made = items.map((item) => this.insert(table, item, query.on_conflict))
        return json(201, single ? made[0] : made)
      }
      if (req.method() === 'DELETE') {
        const id = query.id?.replace(/^eq\./, '')
        if (table === 'uploaded_records') this.uploads = this.uploads.filter((u) => u.id !== id)
        return json(204, undefined)
      }
    }

    // Storage (private bucket old-certificates)
    const obj = /^\/storage\/v1\/object\/(sign\/)?old-certificates\/?(.*)$/.exec(p)
    if (obj) {
      const [, sign, path] = obj
      if (sign) return json(200, { signedURL: `/object/sign/old-certificates/${path}?token=e2e` })
      if (req.method() === 'POST' || req.method() === 'PUT') {
        this.files.set(decodeURIComponent(path), Number(req.headers()['content-length'] || 0))
        return json(200, { Key: `old-certificates/${path}`, Id: path })
      }
      if (req.method() === 'DELETE') {
        for (const prefix of (body as { prefixes?: string[] })?.prefixes || []) this.files.delete(prefix)
        return json(200, [])
      }
    }
    // Stored certificate QR images. The verify page loads the public URL, and
    // saving a certificate uploads the PNG.
    const qr = /^\/storage\/v1\/object\/(?:public\/)?certificate-qr\/?(.*)$/.exec(p)
    if (qr) {
      const path = decodeURIComponent(qr[1])
      if (req.method() === 'POST' || req.method() === 'PUT') {
        this.files.set(path, Number(req.headers()['content-length'] || 0))
        const png = pngIn(req.postDataBuffer())
        if (png) this.qrImages.set(path, png)
        return json(200, { Key: `certificate-qr/${path}`, Id: path })
      }
      if (req.method() === 'GET' || req.method() === 'HEAD') {
        return route.fulfill({
          status: 200,
          contentType: 'image/png',
          headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=31536000' },
          // The uploaded image; a certificate seeded by a test has none, so it gets a 1x1 placeholder.
          body: this.qrImages.get(path) ?? Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
        })
      }
    }

    return this.miss(route, req)
  }

  private rowsOf(table: string): unknown[] | null {
    switch (table) {
      case 'saved_templates': return []
      case 'certificates': return [...this.certificates].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(({ owner_id, ...c }) => c)
      case 'clients': return this.clients
      case 'reminders': return this.reminders
      case 'uploaded_records': return this.uploads
      default: return null
    }
  }

  private insert(table: string, item: Record<string, unknown>, onConflict?: string) {
    if (table === 'certificates') return this.addCertificate(item.fields as Record<string, unknown>, { lang: String(item.lang), created_at: new Date().toISOString() })
    if (table === 'clients') {
      const row = { ...item, owner_id: this.user.id } as Client
      const same = (c: Client) => (onConflict || 'owner_id,client,location').split(',').every((k) => (c as Record<string, unknown>)[k] === (row as Record<string, unknown>)[k])
      this.clients = [...this.clients.filter((c) => !same(c)), row]
      return row
    }
    if (table === 'reminders') {
      const row = { ...(item as Omit<Reminder, 'sent_at'>), sent_at: new Date().toISOString() }
      this.reminders.push(row)
      return row
    }
    const row = { id: `up-${this.seq++}`, created_at: new Date().toISOString(), ...item } as unknown as Upload
    this.uploads.push(row)
    return row
  }

  private miss(route: Route, req: Request) {
    this.unhandled.push(`${req.method()} ${new URL(req.url()).pathname}`)
    return route.fulfill({ status: 501, contentType: 'application/json', body: JSON.stringify({ message: 'not faked in e2e' }) })
  }
}

// supabase-js uploads a Blob as multipart form data: cut the PNG out of it.
function pngIn(body: Buffer | null): Buffer | null {
  if (!body) return null
  const start = body.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const iend = body.indexOf('IEND', start)
  return start < 0 || iend < 0 ? null : body.subarray(start, iend + 8)
}

function parseBody(req: Request): unknown {
  const raw = req.postData()
  if (!raw) return undefined
  try { return JSON.parse(raw) } catch { return raw }
}
