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
