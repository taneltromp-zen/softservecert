import { test, expect } from './support/fixtures'
import type { Page } from '@playwright/test'
import { Header } from './support/app'

// Stands in for /api/subscription (Stripe).
async function fakePlan(page: Page, { subscription = { cancelled: false, until: '2027-01-25' } as { cancelled: boolean; until: string } | null } = {}) {
  const state = { subscription, actions: [] as string[], fail: false }
  await page.route('**/api/subscription', async (route) => {
    const req = route.request()
    expect(req.headers().authorization).toMatch(/^Bearer .+/)
    if (req.method() === 'POST') {
      const { action } = req.postDataJSON()
      state.actions.push(action)
      if (state.fail) return route.fulfill({ status: 502, json: { error: 'e2e' } })
      state.subscription = { ...state.subscription!, cancelled: action === 'cancel' }
    }
    return route.fulfill({ json: { subscription: state.subscription } })
  })
  return state
}

async function openAccount(page: Page, path = '/', menu = 'Menu', account = 'Plan and billing') {
  await page.goto(path)
  const button = page.getByRole('button', { name: account, exact: true })
  const menuButton = page.getByRole('button', { name: menu, exact: true })
  if (await menuButton.isVisible()) await menuButton.click()
  await new Header(page).openAccountMenu()
  await button.click()
}

test.describe('cancel a paid plan', () => {
  test('cancel after confirming, then resume', async ({ page, signedIn }) => {
    signedIn.paid = true
    const plan = await fakePlan(page)
    await openAccount(page)
    const panel = page.getByRole('dialog')
    await expect(panel.getByText('Renews on 01/25/2027.')).toBeVisible()

    await panel.getByRole('button', { name: 'Cancel subscription' }).click()
    await expect(panel.getByText('You can issue certificates until 01/25/2027')).toBeVisible()
    await panel.getByRole('button', { name: 'Keep my plan' }).click()
    expect(plan.actions).toEqual([])

    await panel.getByRole('button', { name: 'Cancel subscription' }).click()
    await panel.getByRole('button', { name: 'Yes, cancel' }).click()
    await expect(panel.getByText('Cancelled. You can issue certificates until 01/25/2027.')).toBeVisible()
    await panel.getByRole('button', { name: 'Resume my plan' }).click()
    await expect(panel.getByText('Renews on 01/25/2027.')).toBeVisible()
    expect(plan.actions).toEqual(['cancel', 'resume'])
  })

  test('a failure is shown and the plan stays', async ({ page, signedIn }) => {
    signedIn.paid = true
    const plan = await fakePlan(page)
    plan.fail = true
    await openAccount(page)
    const panel = page.getByRole('dialog')
    await panel.getByRole('button', { name: 'Cancel subscription' }).click()
    await panel.getByRole('button', { name: 'Yes, cancel' }).click()
    await expect(panel.getByRole('alert')).toContainText('Try again or email')
    await expect(panel.getByText('Renews on 01/25/2027.')).toBeVisible()
  })

  test('without a subscription to manage, the email address is shown', async ({ page, signedIn }) => {
    signedIn.paid = true
    await fakePlan(page, { subscription: null })
    await openAccount(page)
    await expect(page.getByRole('dialog').getByText('To cancel, email')).toBeVisible()
  })

  test('a free account sees the plans and no cancel button', async ({ page, signedIn }) => {
    await openAccount(page)
    const panel = page.getByRole('dialog')
    await expect(panel.getByRole('link', { name: 'Founding, $29/mo' })).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Cancel subscription' })).toHaveCount(0)
  })
})
