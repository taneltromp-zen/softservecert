// A small typed client over Supabase's HTTP APIs (PostgREST, RPC, Storage,
// Auth admin, Edge Functions), built on Playwright's request context so every
// call shows up in test traces. Each client speaks as one role: anon, a
// signed-in technician, or the service role.
import { randomUUID } from 'node:crypto'
import type { APIRequestContext, APIResponse } from '@playwright/test'
import { env } from './env'

export type Result<T = unknown> = { status: number; ok: boolean; data: T; error?: { code?: string; message?: string } }

async function read<T>(res: APIResponse): Promise<Result<T>> {
  const text = await res.text()
  let body: unknown = text
  try { body = text ? JSON.parse(text) : null } catch { /* plain text */ }
  const ok = res.ok()
  return { status: res.status(), ok, data: (ok ? body : null) as T, error: ok ? undefined : (body as Result['error']) }
}

export class SupabaseApi {
  constructor(
    readonly request: APIRequestContext,
    /** User access token, the service key, or empty for anon. */
    readonly token = '',
    readonly apiKey = env.anonKey,
  ) {}

  /** Same connection, acting as someone else. */
  as(token: string, apiKey = this.apiKey) {
    return new SupabaseApi(this.request, token, apiKey)
  }

  headers(extra: Record<string, string> = {}) {
    const h: Record<string, string> = { apikey: this.apiKey, ...extra }
    // New-style publishable keys (sb_publishable_…) are not JWTs and go only in apikey.
    const bearer = this.token || (this.apiKey.startsWith('eyJ') ? this.apiKey : '')
    if (bearer) h.Authorization = `Bearer ${bearer}`
    return h
  }

  // PostgREST ---------------------------------------------------------------

  select<T = Record<string, unknown>[]>(table: string, query: Record<string, string> = { select: '*' }) {
    return this.request.get(`${env.url}/rest/v1/${table}`, { headers: this.headers(), params: query }).then((r) => read<T>(r))
  }

  insert<T = Record<string, unknown>[]>(table: string, rows: object | object[], { upsertOn = '', select = '*' } = {}) {
    const prefer = ['return=representation', ...(upsertOn ? ['resolution=merge-duplicates'] : [])].join(',')
    const params: Record<string, string> = { select, ...(upsertOn ? { on_conflict: upsertOn } : {}) }
    return this.request.post(`${env.url}/rest/v1/${table}`, { headers: this.headers({ Prefer: prefer }), params, data: rows }).then((r) => read<T>(r))
  }

  update<T = Record<string, unknown>[]>(table: string, filter: Record<string, string>, patch: object) {
    return this.request.patch(`${env.url}/rest/v1/${table}`, { headers: this.headers({ Prefer: 'return=representation' }), params: filter, data: patch }).then((r) => read<T>(r))
  }

  delete<T = Record<string, unknown>[]>(table: string, filter: Record<string, string>) {
    return this.request.delete(`${env.url}/rest/v1/${table}`, { headers: this.headers({ Prefer: 'return=representation' }), params: filter }).then((r) => read<T>(r))
  }

  rpc<T = unknown>(fn: string, args: object = {}) {
    return this.request.post(`${env.url}/rest/v1/rpc/${fn}`, { headers: this.headers(), data: args }).then((r) => read<T>(r))
  }

  // Storage ---------------------------------------------------------------

  upload(bucket: string, path: string, body: Buffer, contentType = 'application/pdf') {
    return this.request.post(`${env.url}/storage/v1/object/${bucket}/${path}`, { headers: this.headers({ 'Content-Type': contentType }), data: body }).then((r) => read(r))
  }

  download(bucket: string, path: string) {
    return this.request.get(`${env.url}/storage/v1/object/authenticated/${bucket}/${path}`, { headers: this.headers() })
  }

  list(bucket: string, prefix = '') {
    return this.request.post(`${env.url}/storage/v1/object/list/${bucket}`, { headers: this.headers(), data: { prefix, limit: 100 } }).then((r) => read<{ name: string }[]>(r))
  }

  removeFiles(bucket: string, paths: string[]) {
    return this.request.delete(`${env.url}/storage/v1/object/${bucket}`, { headers: this.headers(), data: { prefixes: paths } }).then((r) => read(r))
  }

  signedUrl(bucket: string, path: string, expiresIn = 60) {
    return this.request.post(`${env.url}/storage/v1/object/sign/${bucket}/${path}`, { headers: this.headers(), data: { expiresIn } }).then((r) => read<{ signedURL: string }>(r))
  }

  // Edge Functions ----------------------------------------------------------

  fn(name: string, { body = {}, headers = {}, query = {} }: { body?: object; headers?: Record<string, string>; query?: Record<string, string> } = {}) {
    return this.request.post(`${env.url}/functions/v1/${name}`, { headers: this.headers(headers), params: query, data: body }).then((r) => read(r))
  }

  // Auth ------------------------------------------------------------------

  authSettings() {
    return this.request.get(`${env.url}/auth/v1/settings`, { headers: this.headers() }).then((r) => read<Record<string, unknown>>(r))
  }
}

export type TestUser = { id: string; email: string; token: string; api: SupabaseApi }

/** Creates confirmed users with a password and signs them in. Service role only. */
export class AuthAdmin {
  private made: string[] = []
  constructor(readonly request: APIRequestContext) {}

  private headers() {
    return { apikey: env.serviceKey, Authorization: `Bearer ${env.serviceKey}` }
  }

  /** confirmed: false = signed up with a password and never opened an email link. */
  async createUser(label: string, { confirmed = true } = {}): Promise<TestUser> {
    const email = `api-${label}-${randomUUID().slice(0, 8)}@example.test`
    const password = `${randomUUID()}-A1!`
    const created = await this.request.post(`${env.url}/auth/v1/admin/users`, {
      headers: this.headers(), data: { email, password, email_confirm: true },
    })
    if (!created.ok()) throw new Error(`create user: ${created.status()} ${await created.text()}`)
    const { id } = await created.json()
    this.made.push(id)
    if (confirmed) {
      const marked = await this.request.post(`${env.url}/rest/v1/confirmed_emails`, { headers: this.headers(), data: { user_id: id } })
      if (!marked.ok()) throw new Error(`confirm user: ${marked.status()} ${await marked.text()}`)
    }
    const signIn = await this.request.post(`${env.url}/auth/v1/token`, {
      headers: { apikey: env.anonKey }, params: { grant_type: 'password' }, data: { email, password },
    })
    if (!signIn.ok()) throw new Error(`sign in: ${signIn.status()} ${await signIn.text()}`)
    const { access_token } = await signIn.json()
    return { id, email, token: access_token, api: new SupabaseApi(this.request, access_token) }
  }

  /** Signs in the way the email link does, without sending the email. */
  async openEmailLink(user: TestUser): Promise<SupabaseApi> {
    const link = await this.request.post(`${env.url}/auth/v1/admin/generate_link`, { headers: this.headers(), data: { type: 'magiclink', email: user.email } })
    if (!link.ok()) throw new Error(`generate link: ${link.status()} ${await link.text()}`)
    const { hashed_token } = await link.json()
    const res = await this.request.post(`${env.url}/auth/v1/verify`, { headers: { apikey: env.anonKey }, data: { type: 'magiclink', token_hash: hashed_token } })
    if (!res.ok()) throw new Error(`open link: ${res.status()} ${await res.text()}`)
    return new SupabaseApi(this.request, (await res.json()).access_token)
  }

  /** Deletes every user this admin made; their rows go with them (on delete cascade). */
  async cleanup() {
    for (const id of this.made.splice(0)) {
      await this.request.delete(`${env.url}/auth/v1/admin/users/${id}`, { headers: this.headers() })
    }
  }
}
