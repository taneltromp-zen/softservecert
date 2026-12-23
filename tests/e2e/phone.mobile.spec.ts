import { test, expect } from './support/fixtures'
import { Generator, Header, OHIO_VISIT } from './support/app'

// Technicians fill certificates on their phone at the machine.
test.describe('on a phone', () => {
  test('the menu opens the navigation and every language is tappable', async ({ page, supa }) => {
    await page.goto('/')
    const header = new Header(page)
    const nav = page.getByRole('navigation', { name: 'Main navigation' })
    await expect(nav).toBeHidden()
    await header.menuButton().click()
    await expect(header.menuButton()).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: 'Pricing' })).toBeVisible()
    for (const code of ['EN', 'ES', 'FR', 'DE'] as const) {
      const button = header.language(code)
      await expect(button).toBeInViewport()
      const box = (await button.boundingBox())!
      expect(box.height, `${code} button tap height`).toBeGreaterThanOrEqual(24)
    }
    await header.language('DE').click()
    await expect(page).toHaveURL(/\/de$/)
    await expect(nav).toBeHidden()
  })

  test('the page never scrolls sideways', async ({ page, supa }) => {
    for (const path of ['/', '/de', '/verify?id=SSC-DEMO-0042']) {
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0)
    }
  })

  test('Form and Preview tabs switch the generator pane', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill({ client: OHIO_VISIT.client, machine: OHIO_VISIT.machine })
    await expect(gen.certificate).toBeHidden()
    await page.getByRole('button', { name: 'Preview and issue' }).click()
    await expect(page.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true')
    await expect(gen.certificate).toBeVisible()
    await expect(gen.certificate).toContainText(OHIO_VISIT.client)
    await page.getByRole('tab', { name: 'Form' }).click()
    await expect(gen.field('Client name')).toBeVisible()
  })

  test('tapping a blank line in the preview goes back to its field', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await page.getByRole('tab', { name: 'Preview' }).click()
    await gen.certificate.getByRole('button', { name: 'Location: Add' }).click()
    await expect(page.getByRole('tab', { name: 'Form' })).toHaveAttribute('aria-selected', 'true')
    await expect(gen.field(/^Location/)).toBeFocused()
  })

  test('sign-in from the menu', async ({ page, supa }) => {
    await page.goto('/')
    await new Header(page).menuButton().click()
    await new Header(page).signInButton().click()
    await expect(page.getByLabel('Your email')).toBeInViewport()
  })
})
