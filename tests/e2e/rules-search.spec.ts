import { test, expect } from './support/fixtures'

test.describe('country rules search', () => {
  test('the rules search is clear and lists every country', async ({ page }) => {
    await page.goto('/')
    // Open the menu on mobile; on desktop the select is in the header menu area
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()

    const select = page.locator('#rules-country')
    await expect(select).toBeVisible()
    await expect(page.getByLabel(/Rules by country|Normas por país|Règles par pays|Regeln nach Land/)).toBeVisible()

    const options = select.locator('option')
    await expect(options).toHaveCount(8) // placeholder + 7 countries

    const labels = await options.allTextContents()
    expect(labels).toEqual(expect.arrayContaining([
      'United States',
      'Canada',
      'United Kingdom',
      'España',
      'France',
      'Deutschland',
      'European Union',
    ]))
  })

  test('choosing a country goes to the matching rules page', async ({ page }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: /menu/i })
    if (await menuBtn.isVisible()) await menuBtn.click()

    const cases = [
      { value: '/us-soft-serve-cleaning-rules', heading: /United States|US/i },
      { value: '/ca-soft-serve-cleaning', heading: /Canada/i },
      { value: '/uk-soft-serve-cleaning', heading: /United Kingdom|UK/i },
      { value: '/eu-soft-serve-cleaning-rules', heading: /European Union|EU/i },
    ]

    for (const c of cases) {
      await page.goto('/')
      if (await menuBtn.isVisible()) await menuBtn.click()
      await page.locator('#rules-country').selectOption(c.value)
      await expect(page).toHaveURL(new RegExp(c.value.replace(/\//g, '\\/')))
      await expect(page.getByRole('heading', { level: 1 })).toContainText(c.heading)
    }
  })

  test('language versions of the search still list the same countries', async ({ page }) => {
    for (const path of ['/es', '/fr', '/de']) {
      await page.goto(path)
      const menuBtn = page.getByRole('button', { name: /menu|menú|menü/i })
      if (await menuBtn.isVisible()) await menuBtn.click()
      const select = page.locator('#rules-country')
      await expect(select).toBeVisible()
      const labels = await select.locator('option').allTextContents()
      expect(labels.some(l => /United States|Canada|España|France|Deutschland/.test(l))).toBe(true)
    }
  })
})
