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
test.describe('search box placement', () => {
  test('it is on the rules, verify and legal pages but not on the home page', async ({ page }) => {
    for (const path of ['/us-soft-serve-cleaning-rules', '/ca-soft-serve-cleaning-rules', '/fr/regles-nettoyage-machines-glace-italienne', '/verify', '/privacy', '/terms', '/soft-serve-cleaning-checklist']) {
      await page.goto(path)
      await expect(page.getByRole('combobox', { name: /search|rechercher|buscar|suchen/i }), path).toBeVisible()
    }
    for (const path of ['/', '/de']) {
      await page.goto(path)
      await expect(page.locator('#rules-country'), path).toHaveCount(0)
    }
  })

  test('results open as a list under the field and Enter goes to the first match', async ({ page }) => {
    await page.goto('/ca-soft-serve-cleaning-rules')
    const input = page.locator('#rules-country')
    await expect(page.locator('.rules-results')).toBeHidden()
    await input.fill('can')
    await expect(page.locator('.rules-results a')).toHaveText(['Canada'])
    await input.press('Escape')
    await expect(page.locator('.rules-results')).toBeHidden()
    await input.fill('germ')
    await input.press('Enter')
    await expect(page).toHaveURL(/\/de\/softeis-maschinen-reinigung-vorschriften$/)
  })
})

test('the footer lists the info pages in the visitor\'s language', async ({ page }) => {
  await page.goto('/de')
  await expect(page.locator('footer a[href="/de/reinigungscheckliste-soft-serve"]')).toHaveCount(1)
  await page.goto('/us-soft-serve-cleaning-rules')
  await expect(page.locator('footer a[href="/soft-serve-cleaning-checklist"]')).toHaveCount(1)
})
