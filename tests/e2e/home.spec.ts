import { test, expect } from './support/fixtures'
import { Header } from './support/app'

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

  test('pricing shows the founding offer first, and both plan buttons', async ({ page, supa }) => {
    await page.goto('/#pricing')
    const pricing = page.locator('#pricing')
    const prices = pricing.locator('.price')
    await expect(prices.first()).toContainText('$29')
    await expect(prices.nth(1)).toContainText('$49')
    await expect(pricing.getByRole('link', { name: 'Get the $29 founding price' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
    await expect(pricing.getByRole('link', { name: 'Choose monthly, $49' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
  })

  test('the free offer opens the form, not a payment page', async ({ page, supa }) => {
    await page.goto('/')
    const free = page.getByRole('link', { name: 'Make a free certificate' })
    await expect(free).toHaveCount(3)
    for (const link of await free.all()) await expect(link).toHaveAttribute('href', '#generator')
    await expect(page.locator('#pricing')).toContainText('30-day refund')
    await expect(page.locator('main')).not.toContainText(/Your logo|Send by email|Hash recorded/)
  })

  test('the terms section that Stripe checkout links to exists', async ({ page }) => {
    await page.goto('/terms#refund')
    await expect(page.locator('#refund')).toHaveText('30-day refund')
    await expect(page.locator('#withdrawal')).toBeVisible()
  })

  test('guide pages end with the free offer, in the home page words', async ({ page }) => {
    for (const [path, name, href] of [
      ['/what-inspectors-look-for', 'Make a free certificate', '/#generator'],
      ['/es/que-buscan-los-inspectores', 'Crear un certificado gratis', '/es#generator'],
      ['/fr/ce-que-recherchent-les-inspecteurs', 'Créer un certificat gratuit', '/fr#generator'],
      ['/de/was-inspektoren-pruefen', 'Kostenlose Bescheinigung erstellen', '/de#generator'],
    ]) {
      await page.goto(path)
      await expect(page.getByRole('link', { name })).toHaveAttribute('href', href)
    }
  })

  test('a price button goes to Stripe checkout, not to sign-in', async ({ page, supa }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Get the $29 founding price' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\/00w6oJ4FT5EQcagfi77Vm00/)
  })

  test('signed in, account and records stay in header dialogs and the price is the button', async ({ page, signedIn }) => {
    await page.goto('/')
    await expect(page.locator('#records')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Plan and billing' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Account', exact: true }).click()
    await page.getByRole('button', { name: 'Plan and billing' }).click()
    const account = page.getByRole('dialog')
    await expect(account.getByRole('heading', { name: 'Plan and billing' })).toBeVisible()
    await expect(account.getByText(signedIn.user.email)).toBeVisible()
    await expect(account.getByText('Free (first 5 certificates)')).toBeVisible()
    await expect(account).not.toContainText(/trial/i)
    await account.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.goto('/#pricing')
    const pricing = page.locator('#pricing')
    await expect(pricing.getByRole('link', { name: 'Get the $29 founding price' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\/00w6oJ4FT5EQcagfi77Vm00/)
    await expect(pricing.getByRole('link', { name: 'Choose monthly, $49' })).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//)
    await expect(pricing.getByText('Add a card')).toHaveCount(0)
    await expect(pricing).toContainText('first 5 certificates are free')
  })

  test('sign-in with email and password works', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByLabel('Your email').fill('new.tech@example.test')
    await page.getByLabel('Password', { exact: true }).fill('testpass123')
    await page.getByRole('button', { name: 'Sign in', exact: true }).nth(1).click()
    // Fake Supabase accepts the password sign-in
    await expect(page.getByRole('button', { name: /My records|Records/i })).toBeVisible()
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
    await new Header(page).openLanguages()
    await new Header(page).language('DE').click()
    await expect(page).toHaveURL(/\/de$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Sauberkeits\u00ADnachweis|Sauberkeitsnachweis/)

    // Coming back to / later opens German, because the visitor picked it.
    await page.goto('/')
    await expect(page).toHaveURL(/\/de$/)

    // Picking English sticks too, even though / redirected before.
    await new Header(page).openLanguages()
    await new Header(page).language('EN').click()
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

test('About and Contact open from the footer', async ({ page }) => {
  for (const [path, heading] of [['/about', 'About SoftServeCert'], ['/contact', 'Contact SoftServeCert']]) {
    await page.goto('/')
    await page.locator(`footer a[href="${path}"]`).click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
  }
})
