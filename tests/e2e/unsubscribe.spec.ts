import { test, expect } from './support/fixtures'

const TOKEN = '11111111-2222-4333-8444-555555555555'

test('the stop link works only after the button is pressed', async ({ page, supa }) => {
  void supa
  const calls: unknown[] = []
  await page.route('**/rest/v1/rpc/stop_reminders', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback()
    calls.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, json: true })
  })
  await page.goto(`/unsubscribe?t=${TOKEN}`)
  await expect(page.getByRole('heading', { name: 'Stop reminder emails' })).toBeVisible()
  expect(calls).toEqual([])
  await page.getByRole('button', { name: 'Stop emails' }).click()
  await expect(page.getByRole('status')).toContainText('You will get no more reminder emails')
  expect(calls).toEqual([{ p_token: TOKEN }])
})

test('a broken stop link says who to email', async ({ page, supa }) => {
  void supa
  await page.goto('/unsubscribe?t=nope')
  await expect(page.getByRole('status')).toContainText('daniel@softservecert.com')
  await expect(page.getByRole('button', { name: 'Stop emails' })).toBeHidden()
})
