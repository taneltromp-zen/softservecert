import { defineConfig, devices } from '@playwright/test'

// UI end-to-end tests. They run the production build (npm run build) behind a
// small server that applies vercel.json rewrites, with Supabase faked in the
// browser (tests/e2e/support/fakeSupabase.ts). Nothing reaches production.
// API and unit tests have their own config: playwright.api.config.ts.
const port = Number(process.env.E2E_PORT || 4173)
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${port}`
// Locally you can use an installed Chrome: PW_CHANNEL=chrome npm run test:e2e
const channel = process.env.PW_CHANNEL || undefined

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['github']] : [['list']],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL,
    locale: 'en-US',
    timezoneId: 'America/New_York',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel }, testIgnore: /\.mobile\.spec\.ts$/ },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel }, testMatch: /\.(mobile|both)\.spec\.ts$/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `${process.env.E2E_SKIP_BUILD ? '' : 'npm run build && '}node tests/e2e/support/serve.mjs ${port}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
})
