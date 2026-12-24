import { test as base, expect, type Page } from '@playwright/test'
import { FakeSupabase } from './fakeSupabase'

type Fixtures = {
  /** Fake Supabase backend; call supa.install() is done for you (signed out). */
  supa: FakeSupabase
  /** Same, but the technician is already signed in when the page loads. */
  signedIn: FakeSupabase
  /** Browser console errors and uncaught page errors seen during the test. */
  consoleErrors: string[]
}

// Hermetic: only the local build answers. Every other host is cut off,
// production Supabase included. Install the fake Supabase after this: later
// routes win, so it answers Supabase calls.
export async function blockOutsideHosts(page: Page) {
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)[^/]+\//, (route) => route.abort())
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
    await blockOutsideHosts(page)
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

/** YYYY-MM-DD, n days from today in the browser's time zone (timezoneId in playwright.config.ts), whatever the machine's own zone is. */
export function isoDays(n: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
  const d = new Date(`${today}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
