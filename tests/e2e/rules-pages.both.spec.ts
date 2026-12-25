import { test, expect } from '@playwright/test'

// One cleaning-rules page per language, each about that country's rules.
const EU_EN = '/eu-soft-serve-cleaning-rules'
const CA_EN = '/ca-soft-serve-cleaning-rules'
const CA_FR = '/fr-ca/regles-nettoyage-machines-creme-glacee-molle'

const PAGES = {
  en: { path: '/us-soft-serve-cleaning-rules', title: /Cleaning Rules by US State/, source: 'codes.ohio.gov' },
  es: { path: '/es/normas-limpieza-maquinas-helado-soft', title: /helado soft en España/, source: 'www.boe.es' },
  fr: { path: '/fr/regles-nettoyage-machines-glace-italienne', title: /glace italienne : règles en France/, source: 'service-public.gouv.fr' },
  de: { path: '/de/softeis-maschinen-reinigung-vorschriften', title: /Vorschriften in Deutschland/, source: 'lgl.bayern.de' },
} as const

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)[^/]+\//, (route) => route.abort())
})

for (const [lang, p] of Object.entries(PAGES)) {
  test(`${lang} rules page is served with its own sources and links to the other languages`, async ({ page }) => {
    await page.goto(p.path)
    await expect(page).toHaveURL(new RegExp(`${p.path}$`))
    await expect(page).toHaveTitle(p.title)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator(`a[href*="${p.source}"]`).first()).toBeAttached()
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://softservecert.com${p.path}`)
    for (const [code, other] of Object.entries(PAGES)) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${code}"]`)).toHaveAttribute('href', `https://softservecert.com${other.path}`)
    }
    const current = page.locator('.lang-switch a[aria-current="page"]')
    await expect(current).toHaveAttribute('href', p.path)
    await expect(current).toBeVisible()
  })
}

test('the EU pages never claim a daily cleaning duty in law', async ({ page }) => {
  for (const lang of ['es', 'fr', 'de'] as const) {
    await page.goto(PAGES[lang].path)
    await expect(page.locator('main')).toContainText('852/2004')
    await expect(page.locator('main')).not.toContainText(/FDA|Food Code/)
  }
})

test('a visitor who picked German on the site sees the German rules page, not the US one', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('ssc-lang', 'de'))
  await page.goto(PAGES.en.path)
  await expect(page).toHaveURL(new RegExp(`${PAGES.de.path}$`))
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test('picking a language on a rules page goes to that country\'s page and is remembered', async ({ page }) => {
  await page.goto(PAGES.en.path)
  await page.locator('.lang-switch a[data-lang="es"]').click()
  await expect(page).toHaveURL(new RegExp(`${PAGES.es.path}$`))
  expect(await page.evaluate(() => window.localStorage.getItem('ssc-lang'))).toBe('es')
  // Going back to the US page now sends the visitor to the Spanish rules again.
  await page.goto(PAGES.en.path)
  await expect(page).toHaveURL(new RegExp(`${PAGES.es.path}$`))
})

test('each language of the site links to its own rules page', async ({ page }) => {
  for (const lang of ['en', 'es', 'fr', 'de'] as const) {
    await page.goto(lang === 'en' ? '/en' : `/${lang}`)
    // Linked once, in the footer, as the first rules link
    await expect(page.locator(`a[href="${PAGES[lang].path}"]`)).toHaveCount(1)
    await expect(page.locator('footer.site-footer .footer-cols > div:nth-child(2) li:first-child a')).toHaveAttribute('href', PAGES[lang].path)
  }
})

test('the old US rules address moves permanently to the one with "us" in it', async ({ page }) => {
  const res = await page.request.get('/soft-serve-cleaning-rules', { maxRedirects: 0 })
  expect(res.status()).toBe(308)
  expect(res.headers().location).toBe(PAGES.en.path)
  await page.goto('/soft-serve-cleaning-rules')
  await expect(page).toHaveURL(new RegExp(`${PAGES.en.path}$`))
})

test('the footer lists every rules page, the EU one in English too', async ({ page }) => {
  for (const path of ['/', '/de', PAGES.es.path, EU_EN]) {
    await page.goto(path)
    const footer = page.locator('footer.site-footer')
    for (const href of [PAGES.en.path, CA_EN, CA_FR, EU_EN, PAGES.es.path, PAGES.fr.path, PAGES.de.path]) await expect(footer.locator(`a[href="${href}"]`)).toHaveCount(1)
  }
})

test('the English EU rules page cites EUR-Lex and links each country page', async ({ page }) => {
  await page.goto(EU_EN)
  await expect(page.locator('h1')).toContainText('European Union')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://softservecert.com${EU_EN}`)
  await expect(page.locator('main a[href*="eur-lex.europa.eu/eli/reg/2004/852"][href$="/eng"]').first()).toBeAttached()
  for (const lang of ['es', 'fr', 'de'] as const) await expect(page.locator(`main a[href="${PAGES[lang].path}"]`)).toHaveCount(1)
  await expect(page.locator('main')).not.toContainText('daily by law')
})

test('a link to another country\'s rules in the footer is not bounced back by the saved language', async ({ page }) => {
  await page.goto('/es')
  await page.evaluate(() => window.localStorage.setItem('ssc-lang', 'es'))
  await page.goto(PAGES.es.path)
  await page.locator(`footer a[href="${PAGES.fr.path}"]`).click()
  await expect(page).toHaveURL(new RegExp(`${PAGES.fr.path}$`))
})

test('the footer links every language, the product sections and share targets, on the site and the rules pages', async ({ page }) => {
  for (const path of ['/es', PAGES.fr.path]) {
    await page.goto(path)
    const footer = page.locator('footer.site-footer')
    for (const [code, href] of [['en', '/'], ['es', '/es'], ['fr', '/fr'], ['de', '/de']]) await expect(footer.locator(`.footer-langs a[hreflang="${code}"]`)).toHaveAttribute('href', href)
    await expect(footer.locator('a[href="/verify"]')).toHaveCount(1)
    await expect(footer.locator('a[href*="linkedin.com/sharing"]')).toHaveCount(1)
    await expect(footer.locator('a[href="mailto:daniel@softservecert.com"]')).toHaveCount(1)
    await expect(footer.locator('a[href^="mailto:?"]')).toHaveCount(1)
    await expect(footer).toContainText('© 2026 SoftServeCert')
  }
})

test('picking a language in the footer is remembered', async ({ page }) => {
  await page.goto('/')
  await page.locator('footer .footer-langs a[hreflang="de"]').click()
  await expect(page).toHaveURL(/\/de$/)
  expect(await page.evaluate(() => window.localStorage.getItem('ssc-lang'))).toBe('de')
})

test('the Canada pages cite the provinces, link each other and never claim a daily duty', async ({ page }) => {
  for (const [path, lang, h1] of [[CA_EN, 'en', /Canada/], [CA_FR, 'fr', /Québec/]] as const) {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('h1')).toContainText(h1)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://softservecert.com${path}`)
    await expect(page.locator('link[rel="alternate"][hreflang="en-CA"]')).toHaveAttribute('href', `https://softservecert.com${CA_EN}`)
    await expect(page.locator('link[rel="alternate"][hreflang="fr-CA"]')).toHaveAttribute('href', `https://softservecert.com${CA_FR}`)
    for (const src of ['www.ontario.ca/laws/regulation/170493', 'quebec.ca/sante/alimentation', 'inspection.canada.ca']) await expect(page.locator(`main a[href*="${src}"]`).first()).toBeAttached()
    await expect(page.locator('main')).not.toContainText(/daily by law|FDA Food Code/)
  }
})

test('a visitor who saved another language still sees the Canada page they opened', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('ssc-lang', 'en'))
  await page.goto(CA_FR)
  await expect(page).toHaveURL(new RegExp(`${CA_FR}$`))
})

test('the US page links the food code of states without a soft-serve rule', async ({ page }) => {
  await page.goto('/us-soft-serve-cleaning-rules')
  const row = (state: string) => page.locator('.guide-editions tr', { has: page.getByRole('rowheader', { name: state, exact: true }) })
  await expect(row('Texas').locator('a')).toHaveAttribute('href', /section-228-1$/)
  await expect(row('Ohio')).toContainText('See the table above')
  await expect(row('Arkansas')).toContainText('not checked yet')
  // The page itself never scrolls sideways; wide tables scroll in their own box.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
