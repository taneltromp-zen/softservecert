import { test, expect } from './support/fixtures'

test('every page sends the security headers and works under the CSP', async ({ page, supa }) => {
  void supa
  const blocked: string[] = []
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) blocked.push(m.text())
  })
  for (const path of ['/', '/de', '/verify?id=SSC-DEMO-0042', '/auth/confirm', '/unsubscribe', '/privacy', '/us-soft-serve-cleaning-rules']) {
    const res = await page.goto(path)
    const headers = res!.headers()
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'")
    expect(headers['x-content-type-options'], path).toBe('nosniff')
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
  }
  expect(blocked).toEqual([])
})
