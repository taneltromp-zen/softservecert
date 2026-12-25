import { test, expect } from './support/fixtures'

// Links are underlined at rest and lose the underline on hover, on every kind of page.
const LINKS: [string, string][] = [
  ['/', '.hero-demo span'],
  ['/', '.footer-cols a[href="/verify"]'],
  ['/', '.footer-legal a[href="/terms"]'],
  ['/us-soft-serve-cleaning-rules', 'main a[href^="https://"]'],
  ['/us-soft-serve-cleaning-rules', '.footer-cols a[href="/verify"]'],
  ['/haccp-soft-serve', '.nav a'],
  ['/terms', '.nav a'],
]

for (const [path, selector] of LINKS) {
  test(`${path}: ${selector} loses its underline on hover`, async ({ page }) => {
    await page.goto(path)
    const link = page.locator(selector).first()
    await expect(link).toHaveCSS('text-decoration-line', 'underline')
    await link.hover()
    await expect(link).toHaveCSS('text-decoration-line', 'none')
  })
}
