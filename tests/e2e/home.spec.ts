import { test, expect } from './support/fixtures'

test.describe('home page', () => {
  test('shows the hero, generator, pricing and FAQ', async ({ page, supa, consoleErrors }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/proof of a clean machine/)
    await expect(page).toHaveTitle(/SoftServeCert/)
    for (const name of ['Generate a certificate', 'Pricing', 'Frequently asked questions']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    }
    const nav = page.getByRole('navigation', { name: 'Main navigation' })
    await expect(nav.getByRole('link', { name: 'Generator' })).toHaveAttribute('href', '#generator')
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
    expect(consoleErrors).toEqual([])
  })

  test('pricing shows the founding offer first, and both trial buttons', async ({ page, supa }) => {
    await page.goto('/#pricing')
    const pricing = page.locator('#pricing')
    const prices = pricing.locator('.price')
    await expect(prices.first()).toContainText('$29')
    await expect(prices.nth(1)).toContainText('$49')
    await expect(pricing.getByRole('link', { name: '14 days free, then $29/mo' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
    await expect(pricing.getByRole('link', { name: '14 days free, then $49/mo' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
  })

  test('a price button goes to Stripe checkout, not to sign-in', async ({ page, supa }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: '14 days free, then $29/mo' })).toHaveAttribute('href', 'https://buy.stripe.com/6oUcN7fae39W6DHeNI7bW01')
  })

  test('signed in, account and records stay in header dialogs and the price is the button', async ({ page, signedIn }) => {
    await page.goto('/')
    await expect(page.locator('#records')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Account', exact: true })).toHaveCount(0)

    await page.getByRole('button', { name: 'Account', exact: true }).click()
    const account = page.getByRole('dialog')
    await expect(account.getByRole('heading', { name: 'Account' })).toBeVisible()
    await expect(account.getByText(signedIn.user.email)).toBeVisible()
    await expect(account.getByText('Free trial')).toBeVisible()
    await expect(account.getByText('Jan 14, 2026')).toBeVisible()
    await account.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.goto('/#pricing')
    const pricing = page.locator('#pricing')
    await expect(pricing.getByRole('link', { name: 'Continue for $29/mo' })).toHaveAttribute('href', 'https://buy.stripe.com/6oUcN7fae39W6DHeNI7bW01')
    await expect(pricing.getByRole('link', { name: 'Continue for $49/mo' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
    await expect(pricing.getByText('Add a card')).toHaveCount(0)
    await expect(pricing).toContainText('Jan 14, 2026')
  })

  test('sign-in sends a magic link to the typed address', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByLabel('Your email').fill('new.tech@example.test')
    await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
    await expect(page.getByText('Check your inbox. We sent a sign-in link to')).toContainText('new.tech@example.test')
    const [otp] = supa.requests('POST', '/auth/v1/otp')
    expect(otp.body).toMatchObject({ email: 'new.tech@example.test' })
  })

  test('the sample certificate links to its verify page', async ({ page, supa }) => {
    await page.goto('/')
    const link = page.locator('a.proof-link')
    await expect(link).toHaveAttribute('href', /\/verify\?id=SSC-DEMO-0042$/)
  })
})

test.describe('languages', () => {
  test('pre-rendered language pages load in their language', async ({ page, supa }) => {
    for (const [path, lang, heading] of [
      ['/de', 'de', /Sauberkeits\u00ADnachweis|Sauberkeitsnachweis/],
      ['/es', 'es', /máquina limpia/],
      ['/fr', 'fr', /.+/],
    ] as const) {
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    }
  })

  test('switching language changes the URL and is remembered', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: /^DE/ }).click()
    await expect(page).toHaveURL(/\/de$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Sauberkeits\u00ADnachweis|Sauberkeitsnachweis/)

    // Coming back to / later opens German, because the visitor picked it.
    await page.goto('/')
    await expect(page).toHaveURL(/\/de$/)

    // Picking English sticks too, even though / redirected before.
    await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: /^EN/ }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('a German browser is sent to /de on first visit', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'de-DE' })
    const page = await context.newPage()
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)[^/]+\//, (route) => route.abort())
    await page.goto('/')
    await expect(page).toHaveURL(/\/de$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await context.close()
  })
})

test('the state cleaning rules page is served', async ({ page }) => {
  await page.goto('/us-soft-serve-cleaning-rules')
  await expect(page).toHaveTitle(/Cleaning Rules by US State/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText('Ohio').first()).toBeVisible()
})
