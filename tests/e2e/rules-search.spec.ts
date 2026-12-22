import { test, expect } from './support/fixtures'

test.describe('country and topic search', () => {
  test('search prefers the language of the current page', async ({ page }) => {
    // English info page: checklist goes to English page
    await page.goto('/how-to-verify-certificate')
    await page.locator('#rules-country').fill('checklist')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/soft-serve-cleaning-checklist')

    // Spanish info page: checklist goes to Spanish page
    await page.goto('/es/como-verificar-certificado')
    await page.locator('#rules-country').fill('lista')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/es/lista-limpieza-soft-serve')

    // French info page: HACCP goes to French page
    await page.goto('/fr/comment-verifier-un-certificat')
    await page.locator('#rules-country').fill('haccp')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/fr/haccp-soft-serve')

    // German info page: ISO goes to German page
    await page.goto('/de/zertifikat-verifizieren')
    await page.locator('#rules-country').fill('iso')
    await expect(page.locator('.rules-results a').first()).toHaveAttribute('href', '/de/iso-22000-soft-serve')
  })

  test('country search still reaches the country rules page', async ({ page }) => {
    await page.goto('/how-to-verify-certificate')
    await page.locator('#rules-country').fill('canada')
    await page.locator('.rules-results a', { hasText: 'Canada' }).click()
    await expect(page).toHaveURL(/\/ca-soft-serve-cleaning/)
  })
})