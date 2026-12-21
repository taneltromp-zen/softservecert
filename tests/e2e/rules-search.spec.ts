import { test, expect } from './support/fixtures'

test.describe('country rules search', () => {
  test('the rules search is clear and filters as you type', async ({ page }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()

    const input = page.locator('#rules-country')
    await expect(input).toBeVisible()
    await expect(page.getByLabel(/Rules by country|Normas por país|Règles par pays|Regeln nach Land/)).toBeVisible()

    // Empty query shows all countries
    await expect(page.locator('.rules-results a')).toHaveCount(7)

    // Partial / typo still finds the right country
    await input.fill('germ')
    await expect(page.locator('.rules-results a')).toContainText(['Deutschland'])

    await input.fill('canad')
    await expect(page.locator('.rules-results a')).toContainText(['Canada'])

    await input.fill('espa')
    await expect(page.locator('.rules-results a')).toContainText(['España'])
  })

  test('choosing a result goes to the matching rules page', async ({ page }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()

    await page.locator('#rules-country').fill('canada')
    await page.locator('.rules-results a', { hasText: 'Canada' }).click()
    await expect(page).toHaveURL(/\/ca-soft-serve-cleaning/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Canada/i)
  })

  test('language versions of the search still work', async ({ page }) => {
    for (const path of ['/es', '/fr', '/de']) {
      await page.goto(path)
      const menuBtn = page.getByRole('button', { name: /menu|menú|menü/i })
      if (await menuBtn.isVisible()) await menuBtn.click()
      const input = page.locator('#rules-country')
      await expect(input).toBeVisible()
      await input.fill('france')
      await expect(page.locator('.rules-results a')).toContainText(['France'])
    }
  })
})
