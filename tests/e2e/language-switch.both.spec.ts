import { test, expect } from './support/fixtures'

// Chrome translates a page back to the browser's language on load unless the page
// says translate="no". It must say so once the visitor picked its language here.
const H1 = { es: /^Entregue a cada cliente/, fr: /^Remettez à chaque client/, de: /^Geben Sie jedem Kunden/, en: /^Hand every client/ } as const

test('footer language links switch the page and stop the browser from translating it back', async ({ page, supa, consoleErrors }) => {
  await page.goto('/')
  for (const lang of ['es', 'fr', 'de', 'en'] as const) {
    await page.locator(`.footer-langs a[hreflang="${lang}"]`).click()
    await expect(page).toHaveURL(new RegExp(lang === 'en' ? '/$' : `/${lang}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(H1[lang])
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('html')).toHaveAttribute('translate', 'no')
    await expect(page.locator('meta[name="google"][content="notranslate"]')).toHaveCount(1)
  }
  expect(consoleErrors).toEqual([])
})

test('footer language links on a rules page do the same', async ({ page }) => {
  await page.goto('/us-soft-serve-cleaning-rules')
  await page.locator('.footer-langs a[hreflang="de"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(H1.de)
  await expect(page.locator('html')).toHaveAttribute('translate', 'no')
})

test('a visitor who picked nothing can still have the page translated, but not the language labels', async ({ page, supa }) => {
  await page.goto('/de')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(H1.de)
  await expect(page.locator('html')).not.toHaveAttribute('translate', 'no')
  await expect(page.locator('.lang-switch')).toHaveAttribute('translate', 'no')
  await expect(page.locator('.footer-langs')).toHaveAttribute('translate', 'no')
})
