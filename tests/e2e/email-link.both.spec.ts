import { test, expect } from './support/fixtures'
import { Generator } from './support/app'

test.describe('opening the link in a sign-in email', () => {
  test('asks for one press over the home page, then opens the account', async ({ page, supa, consoleErrors }) => {
    await page.goto('/auth/confirm?token_hash=e2etoken&type=magiclink')
    const dialog = page.getByRole('dialog', { name: 'Sign in' })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // The one-time token doesn't stay in the address, and nothing is used up before the press.
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe('/')
    expect(supa.requests('POST', '/auth/v1/verify')).toHaveLength(0)

    await dialog.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('dialog').getByText('tech@example.test')).toBeVisible()
    expect(supa.requests('POST', '/auth/v1/verify')[0].body).toMatchObject({ token_hash: 'e2etoken', type: 'magiclink' })
    expect(consoleErrors).toEqual([])

    await page.reload()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('a used link says so and leads to a new one', async ({ page, supa }) => {
    supa.linkExpired = true
    await page.goto('/auth/confirm?token_hash=old&type=magiclink')
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toContainText('already used or has expired')
    await page.getByRole('button', { name: 'Get a new link' }).click()
    await expect(page.getByRole('button', { name: 'Email me a sign-in link' })).toBeVisible()
  })

  test('confirming the email leads back to the waiting certificate', async ({ page, supa }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('ssc-confirming', '1'))
    await page.goto('/auth/confirm?token_hash=e2etoken&type=magiclink')
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(new Generator(page).section).toBeInViewport()
  })
})
