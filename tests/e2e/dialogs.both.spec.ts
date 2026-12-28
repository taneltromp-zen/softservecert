import type { Page } from '@playwright/test'
import { Header } from './support/app'
import { test, expect } from './support/fixtures'

// The menu button only shows on phones, where Plan and billing and My records sit inside the menu.
async function openPanel(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  if (name === 'Plan and billing') await new Header(page).openAccountMenu()
  await page.locator('.site-menu').getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

const scrollY = (page: Page) => page.evaluate(() => window.scrollY)

for (const name of ['Plan and billing', 'My records']) {
  test(`the page does not scroll behind the ${name} dialog`, async ({ page, signedIn }) => {
    await page.goto('/')
    await openPanel(page, name)
    const before = await scrollY(page)
    await expect(page.locator('body')).toHaveCSS('overflow-y', 'hidden')
    await page.keyboard.press('End')
    await page.keyboard.press('Space')
    await page.waitForTimeout(400)
    expect(await scrollY(page)).toBe(before)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden')
  })
}

test('starting the first certificate from My records closes the dialog and goes to the form', async ({ page, signedIn }) => {
  await page.goto('/')
  await openPanel(page, 'My records')
  await page.getByRole('dialog').locator('.btn').first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('#generator')).toBeInViewport()
})

test('a menu link closes the dialog and goes to its section', async ({ page, signedIn }) => {
  await page.goto('/')
  await openPanel(page, 'Plan and billing')
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  await page.locator('.site-menu').getByRole('link', { name: 'Pricing' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('#pricing')).toBeInViewport()
})

for (const name of ['Plan and billing', 'My records']) {
  test(`the x closes the ${name} dialog`, async ({ page, signedIn }) => {
    await page.goto('/')
    await openPanel(page, name)
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
}

for (const name of ['Sign up', 'Sign in']) {
  test(`the x closes the ${name} form and gives focus back to its button`, async ({ page }) => {
    await page.goto('/')
    const menu = page.getByRole('button', { name: 'Menu', exact: true })
    if (await menu.isVisible()) await menu.click()
    const opener = page.locator('.account-actions').getByRole('button', { name, exact: true })
    await opener.click()
    const panel = page.locator('#signin-panel')
    await expect(panel.getByLabel('Your email')).toBeFocused()
    await panel.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(panel).toHaveCount(0)
    await expect(opener).toBeFocused()
  })
}
