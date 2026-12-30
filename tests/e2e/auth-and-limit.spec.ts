import { test, expect } from './support/fixtures'
import { Generator, Header, OHIO_VISIT } from './support/app'

test.describe('authentication and free certificate limit', () => {
  test('sign-up form accepts email and password and shows Google button', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign up' }).click()
    await expect(page.getByLabel('Your email')).toBeVisible()
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()

    await page.getByLabel('Your email').fill('tech@example.test')
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Create account' }).click()

    // Form accepted the credentials (panel may open Records or stay signed in).
    await new Header(page).openAccountMenu()
    await expect(page.getByText('tech@example.test')).toBeVisible({ timeout: 10000 })
  })

  test('sign-in with password works and opens Records', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByLabel('Your email').fill('tech@example.test')
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.locator('#signin-panel').getByRole('button', { name: 'Sign in' }).click()

    await new Header(page).openAccountMenu()
    await expect(page.getByText('tech@example.test')).toBeVisible({ timeout: 10000 })
  })

  test('signing up with an existing account says so and offers a sign-in link', async ({ page, supa }) => {
    supa.accountExists = true
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign up' }).click()
    await page.getByLabel('Your email').fill('tech@example.test')
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page.getByRole('alert')).toContainText('You already have an account with that email.')
    await expect(page.getByText(/We sent a sign-up link/)).toHaveCount(0)

    await expect(page.getByLabel('Your email')).toHaveValue('tech@example.test')
    await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
    await expect(page.getByText('We sent a sign-in link to tech@example.test')).toBeVisible()
    expect(supa.requests('POST', '/auth/v1/otp')[0].body).toMatchObject({ email: 'tech@example.test', create_user: false })
  })

  test('the eye button shows and hides the password', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign up' }).click()
    const password = page.getByLabel('Password', { exact: true })
    await password.fill('password123')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await expect(password).toHaveValue('password123')
    await expect(password).toBeFocused()
    await page.getByRole('button', { name: 'Hide password' }).click()
    await expect(password).toHaveAttribute('type', 'password')

    // Switching between sign-up and sign-in hides it again.
    await page.getByRole('button', { name: 'Show password' }).click()
    await page.getByRole('button', { name: 'Already have an account? Sign in' }).click()
    await expect(password).toHaveAttribute('type', 'password')
  })

  test('Google button is present on both modes', async ({ page, supa }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
    await page.getByRole('button', { name: 'No account yet? Sign up' }).click()
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  })

  test('first 5 certificates are free; the 6th is blocked', async ({ page, signedIn }) => {
    // Seed 5 existing certificates
    for (let i = 0; i < 5; i++) signedIn.addCertificate({ client: `Client ${i}` })

    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()

    await expect(page.getByRole('alert')).toContainText("You've used your 5 free certificates.")
    expect(signedIn.certificates).toHaveLength(5)
  })

  test('someone who just paid can issue a 6th certificate', async ({ page, signedIn }) => {
    for (let i = 0; i < 5; i++) signedIn.addCertificate({ client: `Client ${i}` })
    signedIn.paid = true

    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()

    await expect(page.getByText(/^Saved as/)).toBeVisible()
    expect(signedIn.certificates).toHaveLength(6)
  })

  test('the first certificate waits until the email is confirmed', async ({ page, signedIn }) => {
    signedIn.confirmed = false
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()

    await expect(page.getByText('Confirm your email before your first certificate.')).toBeVisible()
    await expect(page.getByText(/We sent a link to tech@example\.test/)).toBeVisible()
    expect(signedIn.certificates).toHaveLength(0)
    expect(signedIn.requests('POST', '/auth/v1/otp')).toHaveLength(1)
    expect(signedIn.requests('POST', '/auth/v1/otp')[0].body).toMatchObject({ email: 'tech@example.test', create_user: false })

    // Saving again too early doesn't send a second email.
    await gen.issueButton().click()
    await expect(page.getByText(/We sent a link to/)).toBeVisible()
    expect(signedIn.requests('POST', '/auth/v1/otp')).toHaveLength(1)

    // The link opens the site again: the filled-in certificate is there and can be issued.
    signedIn.confirmed = true
    await page.goto('/#account')
    await page.reload()
    await expect(page.locator('#generator')).toBeInViewport()
    await expect(gen.field('Client name')).toHaveValue(OHIO_VISIT.client)
    await gen.issueButton().click()
    await expect(page.getByText(/^Saved as/)).toBeVisible()
    expect(signedIn.certificates).toHaveLength(1)
  })

  test('pricing text mentions first 5 free', async ({ page, supa }) => {
    await page.goto('/#pricing')
    await expect(page.getByText(/First 5 certificates are free/i).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Get the $29 founding price' })).toBeVisible()
  })
})
