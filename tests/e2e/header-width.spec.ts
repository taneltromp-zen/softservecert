import { test, expect } from './support/fixtures'
import { Header } from './support/app'
import { TEST_USER } from './support/fakeSupabase'

// The header must fit the window in every language, signed in or not.
const WIDTHS = [861, 960, 1000, 1001, 1024, 1100, 1280, 1440]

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
        await expect(page.locator('.menu-toggle')).toBeVisible({ visible: width <= 1000 })
      }
      if (who === 'signed in') {
        // A long email is cut short inside the account menu
        await page.setViewportSize({ width: 1001, height: 800 })
        await new Header(page).openAccountMenu()
        await page.locator('.account-email').evaluate((el) => { el.textContent = 'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww@example.test' })
        const over = await page.evaluate(() => {
          const list = document.querySelector('#account-list')!
          return document.querySelector('.account-email')!.getBoundingClientRect().right - list.getBoundingClientRect().right
        })
        expect(over, `${path}, long email`).toBeLessThanOrEqual(0)
      }
    }
  })
}

test('the Menu button opens the whole menu on a small laptop window', async ({ page, signedIn }) => {
  await page.setViewportSize({ width: 960, height: 800 })
  await page.goto('/es')
  await page.locator('.menu-toggle').click()
  await expect(page.locator('.site-menu .nav-link').first()).toBeVisible()
  await expect(page.locator('.lang-switch')).toBeVisible()
  await expect(page.locator('.account-email')).toBeVisible()
  await page.locator('.lang-switch button[lang="de"]').click()
  await expect(page).toHaveURL(/\/de$/)
  await expect(page.locator('.site-menu')).toBeHidden()
})
