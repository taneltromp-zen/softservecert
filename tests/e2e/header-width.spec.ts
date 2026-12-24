import { test, expect } from './support/fixtures'
import { TEST_USER } from './support/fakeSupabase'

// The header must fit the window in every language, signed in or not.
const WIDTHS = [861, 960, 1024, 1100, 1200, 1201, 1280, 1440]

for (const who of ['signed out', 'signed in'] as const) {
  test(`${who}: the header never makes the page wider than the window`, async ({ page, supa }) => {
    if (who === 'signed in') await supa.install(page, { signedIn: true })
    for (const path of ['/', '/es', '/fr', '/de']) {
      await page.setViewportSize({ width: 1440, height: 800 })
      await page.goto(path)
      if (who === 'signed in') await expect(page.locator('.account-email')).toHaveText(TEST_USER.email)
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 })
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0)
        await expect(page.locator('.menu-toggle')).toBeVisible({ visible: width <= 1200 })
      }
      if (who === 'signed in') {
        // Even with a long email the header stays inside the page's right edge
        await page.setViewportSize({ width: 1201, height: 800 })
        await page.locator('.account-email').evaluate((el) => { el.textContent = 'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww@example.test' })
        const over = await page.evaluate(() => {
          const inner = document.querySelector('.header-inner')!
          return document.querySelector('.site-menu')!.getBoundingClientRect().right - (inner.getBoundingClientRect().right - parseFloat(getComputedStyle(inner).paddingRight))
        })
        expect(over, `${path}, long email`).toBeLessThanOrEqual(0.5)
      }
    }
  })
}

test('the Menu button opens the whole menu on a small laptop window', async ({ page, signedIn }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await page.goto('/es')
  await page.locator('.menu-toggle').click()
  await expect(page.locator('.site-menu .nav-link').first()).toBeVisible()
  await expect(page.locator('.lang-switch')).toBeVisible()
  await expect(page.locator('.account-email')).toBeVisible()
  await page.locator('.lang-switch button[lang="de"]').click()
  await expect(page).toHaveURL(/\/de$/)
  await expect(page.locator('.site-menu')).toBeHidden()
})
