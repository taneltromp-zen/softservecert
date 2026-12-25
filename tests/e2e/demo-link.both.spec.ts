import { test, expect } from './support/fixtures'

const LABELS = { '/': 'Watch the demo', '/es': 'Ver la demo', '/fr': 'Voir la démo', '/de': 'Demo ansehen' }

for (const [path, label] of Object.entries(LABELS)) {
  test(`${path}: the demo video link sits with the hero buttons and opens in a new tab`, async ({ page }) => {
    await page.goto(path)
    const link = page.locator('.hero-actions').getByRole('link', { name: label, exact: true })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', 'https://youtu.be/-1uAminbS5o')
    await expect(link).toHaveAttribute('target', '_blank')
  })
}
