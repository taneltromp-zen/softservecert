import { test as base, expect } from '@playwright/test'
import { SupabaseApi, AuthAdmin, type TestUser } from './client'
import { env, canWrite, isProduction } from './env'

type Fixtures = {
  /** Anonymous visitor (publishable key only), like the public verify page. */
  anon: SupabaseApi
  /** A fresh signed-in technician, deleted after the test. Writable targets only. */
  tech: TestUser
  /** A second technician, to prove one can't see the other's data. */
  otherTech: TestUser
}
type WorkerFixtures = { admin: AuthAdmin }

export const test = base.extend<Fixtures, WorkerFixtures>({
  admin: [async ({ playwright }, use) => {
    const request = await playwright.request.newContext()
    const admin = new AuthAdmin(request)
    await use(admin)
    await admin.cleanup()
    await request.dispose()
  }, { scope: 'worker' }],

  anon: async ({ request }, use) => use(new SupabaseApi(request)),

  tech: async ({ admin }, use) => use(await admin.createUser('tech')),
  otherTech: async ({ admin }, use) => use(await admin.createUser('other')),
})

/** Skips the current describe block unless the target may be written to. */
export function writesOnly() {
  test.skip(!canWrite, isProduction
    ? 'Target is production: only read-only checks run there.'
    : 'Set API_SERVICE_ROLE_KEY for a local or branch project to run tests that write.')
}

/** PostgREST refuses with 401 (anon) or 403 (signed in) and code 42501 when a grant is missing. */
export function expectDenied(res: { status: number; error?: { code?: string } }) {
  expect([401, 403], `status ${res.status}, error ${JSON.stringify(res.error)}`).toContain(res.status)
  expect(res.error?.code).toBe('42501')
}

export { expect, env }
