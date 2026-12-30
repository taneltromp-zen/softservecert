import { test, expect } from './support/fixtures'

test('the checklist page offers the free log kit and every file downloads', async ({ page, request }) => {
  await page.goto('/soft-serve-cleaning-checklist')
  const kit = page.locator('#log-kit')
  await expect(kit.getByRole('heading', { name: 'Free printable cleaning log' })).toBeVisible()

  const links = await kit.locator('a[download]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))
  expect(links).toHaveLength(3)
  for (const href of links) {
    const file = await request.get(href)
    expect(file.status(), href).toBe(200)
    const start = (await file.body()).subarray(0, 4).toString('latin1')
    expect(start, href).toBe(href.endsWith('.pdf') ? '%PDF' : 'PK\x03\x04')
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
})

test('the inspector and heat-treatment guides link to the log kit', async ({ page }) => {
  for (const path of ['/what-inspectors-look-for', '/heat-treatment-soft-serve-machines']) {
    await page.goto(path)
    await page.getByRole('link', { name: 'free printable cleaning log' }).click()
    await expect(page).toHaveURL(/\/soft-serve-cleaning-checklist#log-kit$/)
  }
})

const TRANSLATED = [
  { page: '/fr/liste-nettoyage-soft-serve', heading: 'Fiches de nettoyage gratuites à imprimer', link: 'fiches de nettoyage gratuites', guides: ['/fr/ce-que-recherchent-les-inspecteurs', '/fr/machines-traitement-thermique'] },
  { page: '/es/lista-limpieza-soft-serve', heading: 'Registro de limpieza gratis para imprimir', link: 'registro de limpieza gratis', guides: ['/es/que-buscan-los-inspectores', '/es/maquinas-tratamiento-termico'] },
  { page: '/de/reinigungscheckliste-soft-serve', heading: 'Kostenloses Reinigungsprotokoll zum Ausdrucken', link: 'kostenloses Reinigungsprotokoll', guides: ['/de/was-inspektoren-pruefen', '/de/waermebehandlungs-soft-serve-maschinen'] },
]

for (const t of TRANSLATED) {
  test(`${t.page} offers its own log kit and its guides link to it`, async ({ page, request }) => {
    await page.goto(t.page)
    const kit = page.locator('#log-kit')
    await expect(kit.getByRole('heading', { name: t.heading })).toBeVisible()
    const links = await kit.locator('a[download]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))
    expect(links).toHaveLength(2)
    for (const href of links) {
      const file = await request.get(href)
      expect(file.status(), href).toBe(200)
      const start = (await file.body()).subarray(0, 4).toString('latin1')
      expect(start, href).toBe(href.endsWith('.pdf') ? '%PDF' : 'PK\x03\x04')
    }
    expect((await request.get((await kit.locator('img').getAttribute('src'))!)).status()).toBe(200)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)

    for (const guide of t.guides) {
      await page.goto(guide)
      await page.getByRole('link', { name: t.link }).click()
      await expect(page).toHaveURL(new RegExp(`${t.page}#log-kit$`))
    }
  })
}
