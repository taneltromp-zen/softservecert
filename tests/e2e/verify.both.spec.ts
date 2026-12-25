import { test, expect } from './support/fixtures'

// Public verification page (verify.html): what an inspector sees after scanning the QR code.
test.describe('verify page', () => {
  test('with no number it explains how to check', async ({ page, supa }) => {
    await page.goto('/verify')
    await expect(page.getByRole('heading', { name: 'Check a certificate' })).toBeVisible()
    await expect(page.getByLabel('Certificate number')).toBeEmpty()
  })

  test('the home-page sample is labelled as a sample, without a lookup', async ({ page, supa }) => {
    await page.goto('/verify?id=SSC-DEMO-0042')
    await expect(page.getByText('Sample record')).toBeVisible()
    await expect(page.locator('#foundNum')).toHaveText('SSC-DEMO-0042')
    await expect(page.locator('#fields')).toContainText('Sweet Scoops')
    expect(supa.requests('POST', '/rest/v1/rpc/verify_certificate')).toHaveLength(0)
  })

  test('the sample asks for no code, and the form opens for another certificate', async ({ page, supa }) => {
    await page.goto('/verify?id=SSC-DEMO-0042')
    await expect(page.getByText("You don't need to type anything for this sample.")).toBeVisible()
    await expect(page.getByLabel('Verification code')).toBeHidden()

    const cert = supa.addCertificate({ client: 'Sweet Scoops', machine: 'Taylor C709' })
    await page.getByRole('button', { name: 'Check another certificate' }).click()
    await expect(page.getByLabel('Certificate number')).toBeFocused()
    await expect(page.getByLabel('Certificate number')).toBeEmpty()
    await page.getByLabel('Certificate number').fill(cert.number)
    await page.getByLabel('Verification code').fill(cert.code)
    await page.getByRole('button', { name: 'Check certificate' }).click()
    await expect(page.getByText('Record found', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Verification code')).toBeHidden()
  })

  test('the sample number can be typed without a code', async ({ page, supa }) => {
    await page.goto('/verify')
    await page.getByLabel('Certificate number').fill('ssc-demo-0042')
    await page.getByRole('button', { name: 'Check certificate' }).click()
    await expect(page.getByText('Sample record')).toBeVisible()
  })

  test('a real certificate is found with its number and code', async ({ page, supa }) => {
    const cert = supa.addCertificate({
      business: 'CleanSwirl Sanitation', client: 'Sweet Scoops', machine: 'Taylor C709', usState: 'OH', machineType: 'heat',
      steps: 'drained,sanitized', result: 'ok', date: '2026-12-15', nextdue: '2026-12-29', tech: 'Alex Rivera',
    })
    // Lower case and spaces, as people type them.
    await page.goto(`/verify?id=${cert.number.toLowerCase()}&code=%20${cert.code.toLowerCase()}`)
    await expect(page.getByText('Record found', { exact: true })).toBeVisible()
    await expect(page.locator('#foundNum')).toHaveText(cert.number)
    const fields = page.locator('#fields')
    await expect(fields).toContainText('Sweet Scoops')
    await expect(fields).toContainText('12/29/2026')
    await expect(fields).toContainText('Heat-treatment')
    await expect(fields).toContainText('Old mix drained and thrown away; Food-contact parts sanitized')
    await expect(fields).toContainText('Machine left clean and in good order')

    const [call] = supa.requests('POST', '/rest/v1/rpc/verify_certificate')
    expect(call.body).toEqual({ p_number: cert.number, p_code: cert.code })
  })

  test('a wrong code finds nothing', async ({ page, supa }) => {
    const cert = supa.addCertificate({ client: 'Sweet Scoops', machine: 'Taylor C709' })
    await page.goto(`/verify?id=${cert.number}&code=WRONG123`)
    await expect(page.getByText('No record found')).toBeVisible()
    await expect(page.locator('#missingNum')).toHaveText(cert.number)
  })

  test('a number without a code is not looked up', async ({ page, supa }) => {
    await page.goto('/verify?id=SSC-2026-0001')
    await expect(page.getByText('No record found')).toBeVisible()
    expect(supa.requests('POST', '/rest/v1/rpc/verify_certificate')).toHaveLength(0)
  })

  test('a signature that is not a PNG data URL is not shown', async ({ page, supa }) => {
    const cert = supa.addCertificate({ client: 'X', machine: 'Y', signature: 'javascript:alert(1)' })
    await page.goto(`/verify?id=${cert.number}&code=${cert.code}`)
    await expect(page.getByText('Record found', { exact: true })).toBeVisible()
    await expect(page.locator('#fields img')).toHaveCount(0)
  })

  test('field values are shown as text, not HTML', async ({ page, supa }) => {
    const cert = supa.addCertificate({ client: '<img src=x onerror="window.pwned=1">', machine: 'Y' })
    await page.goto(`/verify?id=${cert.number}&code=${cert.code}`)
    await expect(page.locator('#fields')).toContainText('<img src=x')
    expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined()
  })

  test('when the record service is down it says so', async ({ page, supa }) => {
    await page.route('**/rest/v1/rpc/verify_certificate', (route) => route.fulfill({ status: 503, body: '' }))
    await page.goto('/verify?id=SSC-2026-0001&code=ABCD1234')
    await expect(page.getByText('Check unavailable')).toBeVisible()
  })

  test('the form looks up what is typed', async ({ page, supa }) => {
    const cert = supa.addCertificate({ client: 'Sweet Scoops', machine: 'Taylor C709' })
    await page.goto('/verify')
    await page.getByLabel('Certificate number').fill(cert.number)
    await page.getByLabel('Verification code').fill(cert.code)
    await page.getByRole('button', { name: 'Check certificate' }).click()
    await expect(page).toHaveURL(new RegExp(`id=${cert.number}`))
    await expect(page.getByText('Record found', { exact: true })).toBeVisible()
  })
})
