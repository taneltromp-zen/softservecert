import type { Browser, Page } from '@playwright/test'
import { test, expect, isoDays, blockOutsideHosts } from './support/fixtures'
import { Generator, Header, Records, OHIO_VISIT } from './support/app'
import { scanQr } from './support/qr'
import type { FakeSupabase } from './support/fakeSupabase'

// The whole service visit, as the technician and then the inspector live it:
// sign in, fill in and sign, issue, find it again later, scan the QR code.
// Certificates are saved in the fake Supabase, which outlives page reloads.

const usDate = (iso: string) => iso.replace(/^(\d+)-(\d+)-(\d+)$/, '$2/$3/$1')

/** Phones keep account buttons in the menu. */
async function openMenu(page: Page, isMobile: boolean) {
  const menu = new Header(page).menuButton()
  if (isMobile && (await menu.getAttribute('aria-expanded')) !== 'true') await menu.click()
}

async function openRecords(page: Page, isMobile: boolean) {
  await openMenu(page, isMobile)
  return new Records(page).open()
}

async function signIn(page: Page, supa: FakeSupabase) {
  await page.getByLabel('Your email').fill(supa.user.email)
  await page.getByLabel('Password', { exact: true }).fill('password123')
  await page.locator('#signin-panel').getByRole('button', { name: 'Sign in' }).click()
  await expect(page.locator('#signin-panel')).toHaveCount(0)
}

async function issue(page: Page, gen: Generator, isMobile: boolean) {
  if (isMobile) await page.getByRole('tab', { name: 'Preview' }).click()
  await gen.issueButton().click()
}

/** Opens a scanned link in a separate browser with nobody signed in, and returns that page. */
async function inspectorOpens(browser: Browser, supa: FakeSupabase, link: string) {
  const context = await browser.newContext({ locale: 'en-US' })
  const page = await context.newPage()
  await blockOutsideHosts(page)
  await supa.install(page)
  await page.goto(link)
  return page
}

test('a technician signs in, issues a signed certificate, finds it again, and an inspector scans it', async ({ page, supa, browser, isMobile, consoleErrors }) => {
  test.setTimeout(60_000)
  const gen = new Generator(page)
  const number = 'SSC-2026-0001'
  let link = ''

  await test.step('fill in and sign the certificate before signing in', async () => {
    await page.goto('/#generator')
    await gen.fill(OHIO_VISIT)
    await gen.sign()
  })

  await test.step('sign in; the filled-in certificate is still there', async () => {
    if (isMobile) await page.getByRole('tab', { name: 'Preview' }).click()
    await page.getByRole('button', { name: 'Sign in to issue certificate' }).click()
    await signIn(page, supa)
    await openMenu(page, isMobile)
    await new Header(page).openAccountMenu()
    await expect(page.locator('.account-email')).toHaveText(supa.user.email)
    if (isMobile) await new Header(page).menuButton().click()
    await expect(gen.certificate).toContainText(OHIO_VISIT.client)
    await expect(gen.certificate.locator('.cert-signature img')).toBeVisible()
  })

  await test.step('issue it: number, code and every field are saved', async () => {
    await issue(page, gen, isMobile)
    await expect(page.getByText(/^Saved as/)).toContainText(number)
    await expect(gen.certificate).toContainText('CODE0001')
    expect(supa.certificates).toHaveLength(1)
    expect(supa.certificates[0].fields).toMatchObject({
      business: OHIO_VISIT.business, client: OHIO_VISIT.client, location: OHIO_VISIT.location, machine: OHIO_VISIT.machine, tech: OHIO_VISIT.tech,
      usState: 'OH', machineType: 'heat', date: isoDays(0), nextdue: isoDays(14),
      heatCycle: isoDays(0), lockout: 'pass', heatLog: 'yes', intervalBasis: 'rule',
      signature: expect.stringMatching(/^data:image\/png;base64,/),
    })
  })

  await test.step('the QR code on the certificate scans to its verify link', async () => {
    link = await scanQr(gen.certificate.locator('img.cert-qr'))
    expect(link).toBe(`${new URL(page.url()).origin}/verify?id=${number}&code=CODE0001`)
    // What was scanned is the stored image, not one redrawn in the browser.
    await expect(gen.certificate.locator('img.cert-qr')).toHaveAttribute('src', /\/certificate-qr\/SSC-2026-0001-CODE0001\.png$/)
  })

  await test.step('it still scans on the printed certificate', async () => {
    await page.emulateMedia({ media: 'print' })
    expect(await scanQr(gen.certificate.locator('img.cert-qr'))).toBe(link)
    await page.emulateMedia({ media: null })
  })

  await test.step('after a reload the technician is still signed in and the machine is on the due list', async () => {
    await page.goto('/')
    const rec = await openRecords(page, isMobile)
    await expect(rec.dueItem(OHIO_VISIT.machine)).toContainText('Due in 14 days')
    await expect(rec.dueItem(OHIO_VISIT.machine)).toContainText(number)
  })

  await test.step('history links to the same record as the QR code', async () => {
    const rec = new Records(page)
    await rec.tab('History').click()
    await expect(rec.section.locator('.client-name')).toHaveText([OHIO_VISIT.client])
    await expect(rec.section.getByRole('link', { name: number })).toHaveAttribute('href', link)
  })

  await test.step('after signing out and in again the record is still there', async () => {
    await page.keyboard.press('Escape')
    await openMenu(page, isMobile)
    await new Header(page).signOut()
    await expect(new Header(page).signInButton()).toBeVisible()
    await page.reload()
    await openMenu(page, isMobile)
    await new Header(page).signInButton().click()
    await signIn(page, supa)
    await expect((await openRecords(page, isMobile)).dueItem(OHIO_VISIT.machine)).toContainText(number)
  })

  await test.step('an inspector who scans the code sees the full record without signing in', async () => {
    const inspector = await inspectorOpens(browser, supa, link)
    await expect(inspector.getByText('Record found', { exact: true })).toBeVisible()
    await expect(inspector.locator('#foundNum')).toHaveText(number)
    const fields = inspector.locator('#fields')
    for (const text of [OHIO_VISIT.business, OHIO_VISIT.client, OHIO_VISIT.location, OHIO_VISIT.machine, OHIO_VISIT.tech, usDate(isoDays(0)), usDate(isoDays(14)), 'Tested, works', 'State rule']) {
      await expect(fields).toContainText(text)
    }
    const signature = fields.getByAltText('Technician signature')
    await expect(signature).toHaveAttribute('src', supa.certificates[0].fields.signature as string)
    // The code shown on the verify page scans to the same place.
    expect(await scanQr(inspector.locator('#foundQr'))).toBe(link)
    await inspector.context().close()
  })

  expect(consoleErrors).toEqual([])
})

test('a repeat visit from a saved record gets its own certificate and QR code', async ({ page, signedIn, browser, isMobile }) => {
  test.setTimeout(60_000)
  const gen = new Generator(page)
  const first = signedIn.addCertificate({
    business: OHIO_VISIT.business, client: OHIO_VISIT.client, location: OHIO_VISIT.location, machine: OHIO_VISIT.machine, tech: OHIO_VISIT.tech,
    usState: 'OH', machineType: 'heat', result: 'ok', date: isoDays(-15), nextdue: isoDays(-1),
  })

  await test.step('start the visit from the overdue machine', async () => {
    await page.goto('/')
    const rec = await openRecords(page, isMobile)
    await expect(rec.dueItem(OHIO_VISIT.machine)).toContainText('Overdue by 1 day')
    await rec.dueItem(OHIO_VISIT.machine).getByRole('button', { name: 'Start visit' }).click()
    await expect(gen.field('Machine / Asset ID')).toHaveValue(OHIO_VISIT.machine)
    // These are checked on every visit, so they don't carry over.
    await expect(gen.form.locator('input[name="lockout"]:checked')).toHaveCount(0)
    await gen.fill({ heatCycle: OHIO_VISIT.heatCycle, lockout: OHIO_VISIT.lockout, heatLog: OHIO_VISIT.heatLog, step: OHIO_VISIT.step, result: OHIO_VISIT.result })
  })

  await test.step('issue the new certificate', async () => {
    await issue(page, gen, isMobile)
    await expect(page.getByText(/^Saved as/)).toContainText('SSC-2026-0002')
  })

  await test.step('the machine moves off overdue and keeps both visits', async () => {
    const rec = await openRecords(page, isMobile)
    await expect(rec.dueItem(OHIO_VISIT.machine)).toContainText('Due in 14 days')
    await rec.tab('History').click()
    await expect(rec.section.getByRole('heading', { name: OHIO_VISIT.machine })).toContainText('2 visits')
    await expect(rec.section.getByRole('link', { name: first.number })).toBeVisible()
    await expect(rec.section.getByRole('link', { name: 'SSC-2026-0002' })).toBeVisible()
    await page.keyboard.press('Escape')
  })

  await test.step('the new QR code opens the new visit, not the old one', async () => {
    const inspector = await inspectorOpens(browser, signedIn, await scanQr(gen.certificate.locator('img.cert-qr')))
    await expect(inspector.locator('#foundNum')).toHaveText('SSC-2026-0002')
    await expect(inspector.locator('#fields')).toContainText(usDate(isoDays(0)))
    await expect(inspector.locator('#fields')).not.toContainText(usDate(isoDays(-15)))
    await inspector.context().close()
  })
})
