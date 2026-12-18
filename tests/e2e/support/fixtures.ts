import { test as base, expect } from '@playwright/test'
import { FakeSupabase } from './fakeSupabase'

type Fixtures = {
  /** Fake Supabase backend; call supa.install() is done for you (signed out). */
  supa: FakeSupabase
  /** Same, but the technician is already signed in when the page loads. */
  signedIn: FakeSupabase
  /** Browser console errors and uncaught page errors seen during the test. */
  consoleErrors: string[]
}

export const test = base.extend<Fixtures>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    page.on('console', (m) => {
      // Requests we abort on purpose (third-party hosts) log as failed loads; ignore those.
      if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push(m.text())
    })
    await use(errors)
  },

  page: async ({ page }, use) => {
    // Hermetic: only the local build answers. Every other host is cut off,
    // production Supabase included; the supa/signedIn fixtures register their
    // fake afterwards, and later routes win, so it answers Supabase calls.
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)[^/]+\//, (route) => route.abort())
    await use(page)
  },

  supa: async ({ page }, use) => {
    const fake = new FakeSupabase()
    await fake.install(page)
    await use(fake)
    expect(fake.unhandled, 'requests the fake Supabase does not answer').toEqual([])
  },

  signedIn: async ({ page }, use) => {
    const fake = new FakeSupabase()
    await fake.install(page, { signedIn: true })
    await use(fake)
    expect(fake.unhandled, 'requests the fake Supabase does not answer').toEqual([])
  },
})

export { expect }

/** YYYY-MM-DD, n days from today in the browser's (local) time zone. */
export function isoDays(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
