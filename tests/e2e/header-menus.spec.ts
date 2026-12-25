import { test, expect } from './support/fixtures'
import { Header } from './support/app'

test('the account menu holds the email, plan and sign out, each once', async ({ page, signedIn }) => {
  await page.goto('/')
  const header = page.locator('.site-header')
  const toggle = header.getByRole('button', { name: 'Account', exact: true })
  await expect(header.getByText(signedIn.user.email)).toBeHidden()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(header.getByText(signedIn.user.email)).toBeVisible()
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await header.getByRole('button', { name: 'Plan and billing' }).click()
  await expect(page.getByRole('dialog', { name: 'Plan and billing' })).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('header menus work from the keyboard and close when you leave them', async ({ page, signedIn }) => {
  await page.goto('/')
  const account = page.locator('.account-toggle')
  const languages = page.locator('.lang-toggle')

  await account.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Plan and billing' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(account).toHaveAttribute('aria-expanded', 'false')
  await expect(account).toBeFocused()

  // Only one is open at a time, and a click elsewhere closes it.
  await account.click()
  await languages.click()
  await expect(account).toHaveAttribute('aria-expanded', 'false')
  await expect(new Header(page).language('FR')).toBeVisible()
  await page.locator('h1').click()
  await expect(new Header(page).language('FR')).toBeHidden()

  await languages.click()
  await new Header(page).language('FR').click()
  await expect(page).toHaveURL(/\/fr$/)
  await expect(languages).toBeFocused()
  await expect(languages).toHaveAttribute('aria-expanded', 'false')
})
