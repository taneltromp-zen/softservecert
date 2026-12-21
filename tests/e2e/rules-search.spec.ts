import { test, expect } from './support/fixtures'

test.describe('country and topic search', () => {
  test('search prefers the language of the current page', async ({ page }) => {
    // English home: checklist goes to English page
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()
    await page.locator('#rules-country').fill('checklist')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/soft-serve-cleaning-checklist')

    // Spanish home: checklist goes to Spanish page
    await page.goto('/es')
    if (await menuBtn.isVisible()) await menuBtn.click()
    await page.locator('#rules-country').fill('lista')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/es/lista-limpieza-soft-serve')

    // French home: HACCP goes to French page
    await page.goto('/fr')
    if (await menuBtn.isVisible()) await menuBtn.click()
    await page.locator('#rules-country').fill('haccp')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/fr/haccp-soft-serve')

    // German home: ISO goes to German page
    await page.goto('/de')
    if (await menuBtn.isVisible()) await menuBtn.click()
    await page.locator('#rules-country').fill('iso')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/de/iso-22000-soft-serve')
  })

  test('country search still reaches the country rules page', async ({ page }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()
    await page.locator('#rules-country').fill('canada')
    await page.locator('.rules-results a', { hasText: 'Canada' }).click()
    await expect(page).toHaveURL(/\/ca-soft-serve-cleaning/)
  })
})
