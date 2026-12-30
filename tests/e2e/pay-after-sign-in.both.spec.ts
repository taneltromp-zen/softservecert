// Nobody reaches the payment page without an account: a payment without one unlocks nothing.
import type { Page } from '@playwright/test'
import { test, expect } from './support/fixtures'
import type { FakeSupabase } from './support/fakeSupabase'

const FOUNDING = 'https://buy.stripe.com/00w6oJ4FT5EQcagfi77Vm00'
const MONTHLY = 'https://buy.stripe.com/6oUeVf1tH6IU8Y4d9Z7Vm01'

/** Answers Stripe locally and records where the browser was sent. */
async function fakeStripe(page: Page) {
  const visits: string[] = []
  await page.route('https://buy.stripe.com/**', (route) => {
    visits.push(route.request().url())
    return route.fulfill({ contentType: 'text/html', body: '<h1>Stripe</h1>' })
  })
  return visits
}

const pick = (page: Page, name: string) => page.locator('#pricing').getByRole('button', { name }).click()

async function fillIn(page: Page, submit: string) {
  await page.getByLabel('Your email').fill('tech@example.test')
  await page.getByLabel('Password', { exact: true }).fill('password123')
  await page.locator('#signin-panel').getByRole('button', { name: submit, exact: true }).click()
}

const withAccount = (url: string, supa: FakeSupabase) => `${url}?client_reference_id=${supa.user.id}`

test('a price button asks for an account, then opens payment for that account', async ({ page, supa }) => {
  const visits = await fakeStripe(page)
  await page.goto('/')
  await pick(page, 'Get the $29 founding price')
  await expect(page.locator('#signin-panel')).toBeInViewport()
  await expect(page.getByText('Create an account or sign in first')).toBeVisible()
  expect(visits).toEqual([])

  await fillIn(page, 'Create account')
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
  expect(visits).toEqual([withAccount(FOUNDING, supa)])

  // Coming back doesn't send them to payment again.
  await page.goto('/')
  await expect(page.locator('#pricing').getByRole('link', { name: 'Get the $29 founding price' })).toHaveAttribute('href', withAccount(FOUNDING, supa))
  expect(visits).toHaveLength(1)
})

test('an existing account signs in and gets the plan it picked', async ({ page, supa }) => {
  const visits = await fakeStripe(page)
  await page.goto('/')
  await pick(page, 'Choose monthly, $49')
  await page.getByRole('button', { name: 'Already have an account? Sign in' }).click()
  await fillIn(page, 'Sign in')
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
  expect(visits).toEqual([withAccount(MONTHLY, supa)])
})

test('someone who already pays is not sent to pay twice', async ({ page, supa }) => {
  supa.paid = true
  const visits = await fakeStripe(page)
  await page.goto('/')
  await pick(page, 'Get the $29 founding price')
  await page.getByRole('button', { name: 'Already have an account? Sign in' }).click()
  await fillIn(page, 'Sign in')
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Plan and billing' })).toBeVisible()
  expect(visits).toEqual([])
})

test('closing the sign-up panel forgets the plan', async ({ page, supa }) => {
  const visits = await fakeStripe(page)
  await page.goto('/')
  await pick(page, 'Get the $29 founding price')
  await page.locator('#signin-panel').getByRole('button', { name: 'Close' }).click()
  expect(await page.evaluate(() => localStorage.getItem('ssc-plan'))).toBeNull()

  await page.locator('.account-actions').getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Create an account or sign in first')).toHaveCount(0)
  await fillIn(page, 'Sign in')
  await expect(page.locator('#signin-panel')).toHaveCount(0)
  await expect(page.locator('#pricing').getByRole('link', { name: 'Get the $29 founding price' })).toBeVisible()
  expect(visits).toEqual([])
})

test('the plan survives signing in with an emailed link', async ({ page, supa }) => {
  const visits = await fakeStripe(page)
  await page.goto('/')
  await pick(page, 'Get the $29 founding price')
  await page.getByRole('button', { name: 'Already have an account? Sign in' }).click()
  await page.getByLabel('Your email').fill('tech@example.test')
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await expect(page.getByText('We sent a sign-in link to tech@example.test')).toBeVisible()
  await page.locator('#signin-panel').getByRole('button', { name: 'Close' }).click()

  await page.goto('/auth/confirm?token_hash=e2e&type=magiclink')
  await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
  expect(visits).toEqual([withAccount(FOUNDING, supa)])
})
