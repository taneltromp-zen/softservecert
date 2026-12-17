import { defineConfig } from '@playwright/test'

// API tests (Supabase REST, RPC, Storage, Edge Functions) and unit tests.
// See tests/api/README.md for the target settings.
export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  timeout: 30_000,
  projects: [
    { name: 'unit', testDir: 'tests/unit' },
    { name: 'api', testDir: 'tests/api', fullyParallel: false, workers: 1 },
  ],
})
