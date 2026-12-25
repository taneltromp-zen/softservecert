import { test, expect, isoDays } from './support/fixtures'
import { Generator, Records, OHIO_VISIT } from './support/app'
import type { FakeSupabase } from './support/fakeSupabase'

const visit = (machine: string, date: string, nextdue: string, more: Record<string, unknown> = {}) => ({
  business: 'CleanSwirl Sanitation', client: 'Sweet Scoops', location: 'Main St 12', tech: 'Alex Rivera',
  usState: 'OH', machineType: 'heat', result: 'ok', machine, date, nextdue, ...more,
})

function seedThreeMachines(supa: FakeSupabase) {
  supa.addCertificate(visit('Taylor A', isoDays(-40), isoDays(-26)))
  supa.addCertificate(visit('Taylor A', isoDays(-20), isoDays(-6))) // newest of A: overdue by 6
  supa.addCertificate(visit('Taylor B', isoDays(-11), isoDays(3))) // due in 3
  supa.addCertificate(visit('Carpigiani C', isoDays(-1), isoDays(20), { client: 'Frosty Cones', location: 'Oak Ave 3' }))
}

test.describe('my records (signed in)', () => {
  test('due list groups machines by how soon they are due', async ({ page, signedIn }) => {
    seedThreeMachines(signedIn)
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await expect(rec.section.getByRole('heading', { name: 'Your clients and machines' })).toBeVisible()
    await expect(page.getByRole('button', { name: signedIn.user.email })).toBeVisible()

    const groups = rec.section.locator('.due-group')
    await expect(groups.locator('.due-group-title')).toHaveText(['Overdue', 'Next 7 days', 'Later'])
    await expect(rec.dueItem('Taylor A')).toContainText('Overdue by 6 days')
    await expect(rec.dueItem('Taylor B')).toContainText('Due in 3 days')
    await expect(rec.dueItem('Carpigiani C')).toContainText('Due in 20 days')
    // Only the newest visit of a machine counts.
    await expect(rec.section.locator('.due-list > li')).toHaveCount(3)
    // Badge on the Due tab: due within 7 days, overdue included.
    await expect(rec.tab('Due').locator('.tab-count')).toHaveText('2')
  })

  test('"Start visit" fills the generator for that machine with today\'s date', async ({ page, signedIn }) => {
    seedThreeMachines(signedIn)
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await rec.dueItem('Taylor B').getByRole('button', { name: 'Start visit' }).click()

    const gen = new Generator(page)
    await expect(page.getByText(/New visit for Taylor B/)).toBeVisible()
    await expect(gen.field('Client name')).toHaveValue('Sweet Scoops')
    await expect(gen.field('Machine / Asset ID')).toHaveValue('Taylor B')
    await expect(gen.field('Technician name')).toHaveValue('Alex Rivera')
    await expect(gen.field(/^Date of service/)).toHaveValue(isoDays(0))
    await expect(gen.field(/^Next due date \*/)).toHaveValue(isoDays(14))
  })

  test('issuing a certificate saves it and gives it a number, code and QR', async ({ page, signedIn }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()

    await expect(page.getByText(/^Saved as/)).toContainText('SSC-2026-0001')
    await expect(gen.certificate).toContainText('CODE0001')
    await expect(gen.certificate.locator('img.cert-qr')).toBeVisible()

    // The app sends only lang and fields; number, code and owner are set by the database.
    const [insert] = signedIn.requests('POST', '/rest/v1/certificates')
    expect(Object.keys(insert.body as object).sort()).toEqual(['fields', 'lang'])
    expect(insert.body).toMatchObject({ lang: 'en', fields: { client: OHIO_VISIT.client, usState: 'OH', machineType: 'heat' } })
    // Empty fields are not stored.
    expect(Object.values((insert.body as { fields: object }).fields)).not.toContain('')

    // The draft is done: a reload doesn't bring it back.
    expect(await page.evaluate(() => localStorage.getItem('ssc-draft'))).toBeNull()
    // And the new machine shows up in the records.
    await expect((await new Records(page).open()).dueItem(OHIO_VISIT.machine)).toBeVisible()
  })

  test('a certificate with blank required lines is not issued', async ({ page, signedIn }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill({ ...OHIO_VISIT, location: '' })
    await gen.issueButton().click()
    await expect(gen.field(/^Location/)).toBeFocused()
    expect(signedIn.requests('POST', '/rest/v1/certificates')).toHaveLength(0)

    await gen.field(/^Location/).fill(OHIO_VISIT.location)
    await gen.issueButton().click()
    await expect(page.getByText(/^Saved as/)).toBeVisible()
  })

  test('a custom form asks for the signature before issuing', async ({ page, signedIn }) => {
    await page.goto('/?template=custom')
    const gen = new Generator(page)
    await gen.field(/^Your business name/).fill(OHIO_VISIT.business)
    await gen.field('Technician name').fill(OHIO_VISIT.tech)
    await gen.issueButton().click()
    await expect(gen.form.getByRole('alert')).toHaveText('Sign here before you issue the certificate.')
    expect(signedIn.requests('POST', '/rest/v1/certificates')).toHaveLength(0)
    await gen.sign()
    await expect(gen.form.getByRole('alert')).toHaveCount(0)
    await gen.issueButton().click()
    await expect(page.getByText(/^Saved as/)).toBeVisible()
  })

  test('a custom form can carry the state rule', async ({ page, signedIn }) => {
    await page.goto('/?template=custom')
    const gen = new Generator(page)
    // The builder's own buttons name the client and machine fields too, so fill the rest.
    const { client, machine, location, ...rest } = OHIO_VISIT
    await gen.fill({ ...rest, lockout: 'fail' })
    await gen.form.locator('#correctiveCustom').fill('Relay replaced')
    await gen.sign()
    await expect(gen.certificate).toContainText('Ohio Adm. Code 3717-1-08.1')
    await gen.issueButton().click()
    await expect(page.getByText(/^Saved as/)).toBeVisible()
    const [insert] = signedIn.requests('POST', '/rest/v1/certificates')
    const { fields } = insert.body as { fields: Record<string, unknown> }
    expect(fields).toMatchObject({ template: 'custom', usState: 'OH', machineType: 'heat', heatCycle: isoDays(0), lockout: 'fail', result: 'deficient', corrective: 'Relay replaced' })
    // This form has no next-due date, so there is no interval to explain.
    expect(fields).not.toHaveProperty('intervalBasis')
  })

  test('a repeat visit keeps an approved longer interval and what it is based on', async ({ page, signedIn }) => {
    signedIn.addCertificate(visit('Taylor A', isoDays(-28), isoDays(0), { usState: 'VA', intervalBasis: 'approval', intervalRef: 'Letter 3/2/2026' }))
    await page.goto('/')
    await (await new Records(page).open()).dueItem('Taylor A').getByRole('button', { name: 'Start visit' }).click()
    const gen = new Generator(page)
    await expect(gen.form.locator('#nextdue')).toHaveValue(isoDays(28))
    await expect(gen.form.locator('#intervalBasis')).toHaveValue('approval')
    await expect(gen.form.locator('#intervalRef')).toHaveValue('Letter 3/2/2026')
  })

  test('"Next machine at this client" keeps the client and clears the machine', async ({ page, signedIn }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()
    await page.getByRole('button', { name: 'Next machine at this client' }).click()
    await expect(gen.field('Client name')).toHaveValue(OHIO_VISIT.client)
    await expect(gen.field('Machine / Asset ID')).toHaveValue('')
    await expect(gen.field('Machine / Asset ID')).toBeFocused()
  })

  test('a failed save says so and keeps the form', async ({ page, signedIn }) => {
    await page.goto('/#generator')
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
    await expect(page.locator('#records')).toHaveCount(0)
    signedIn.failing.add('certificates')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.issueButton().click()
    await expect(page.getByRole('alert')).toHaveText("That didn't work. Check your connection and try again.")
    await expect(gen.field('Client name')).toHaveValue(OHIO_VISIT.client)
  })

  test('client contact is saved privately and used for reminders', async ({ page, signedIn }) => {
    seedThreeMachines(signedIn)
    await page.goto('/')
    const card = (await new Records(page).open()).dueItem('Taylor B')
    await card.getByRole('button', { name: 'Add client phone or email' }).click()
    await card.getByLabel('Client phone').fill('+1 (614) 555-0100')
    await card.getByLabel('Client email').fill('owner@sweetscoops.example')
    await card.getByRole('button', { name: 'Save contact' }).click()

    const [upsert] = signedIn.requests('POST', '/rest/v1/clients')
    expect(upsert.query.on_conflict).toBe('owner_id,client,location')
    expect(upsert.body).toMatchObject({ client: 'Sweet Scoops', location: 'Main St 12', phone: '+1 (614) 555-0100', email: 'owner@sweetscoops.example' })

    await expect(card.getByRole('link', { name: 'Text client' })).toHaveAttribute('href', /^sms:\+16145550100\?&body=/)
    await expect(card.getByRole('link', { name: 'Email client' })).toHaveAttribute('href', /^mailto:owner@sweetscoops\.example\?subject=/)

    // Calendar: an .ics file, and the reminder is logged.
    const download = page.waitForEvent('download')
    await card.getByRole('button', { name: 'Add to calendar' }).click()
    expect((await download).suggestedFilename()).toBe('Taylor-B-due.ics')
    await expect.poll(() => signedIn.requests('POST', '/rest/v1/reminders').length).toBe(1)
    expect(signedIn.requests('POST', '/rest/v1/reminders')[0].body).toMatchObject({ machine_key: 'sweet scoops|main st 12|taylor b', due: isoDays(3), channel: 'calendar' })
    await expect(card).toContainText('Reminded')
  })

  test('history lists every visit by client and can be searched', async ({ page, signedIn }) => {
    seedThreeMachines(signedIn)
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await rec.tab('History').click()
    const names = rec.section.locator('.client-name')
    await expect(names).toHaveCount(2)
    await expect(names.filter({ hasText: 'Sweet Scoops' })).toHaveCount(1)
    await expect(names.filter({ hasText: 'Frosty Cones' })).toHaveCount(1)
    await expect(rec.section.getByRole('heading', { name: /Taylor A/ })).toContainText('2 visits')

    await rec.section.getByPlaceholder('Search client, location, machine or record number').fill('frosty')
    await expect(rec.section.locator('.client-name')).toHaveText(['Frosty Cones'])
    await rec.section.getByPlaceholder('Search client, location, machine or record number').fill('nothing like this')
    await expect(rec.section.getByText('No records match.')).toBeVisible()
  })

  test('a new account sees an empty state with a way to start', async ({ page, signedIn }) => {
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await expect(rec.section.getByRole('heading', { name: 'No records yet' })).toBeVisible()
    await expect(rec.section.getByRole('button', { name: 'Start a certificate' })).toBeVisible()
  })

  test('a failed load offers to try again', async ({ page, signedIn }) => {
    signedIn.failing.add('certificates')
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await expect(rec.section.getByRole('alert')).toContainText('Could not load your records.')
    signedIn.failing.delete('certificates')
    await rec.section.getByRole('button', { name: 'Try again' }).click()
    await expect(rec.section.getByRole('heading', { name: 'No records yet' })).toBeVisible()
  })

  test('signing out hides the records', async ({ page, signedIn }) => {
    await page.goto('/')
    await (await new Records(page).open()).section.waitFor()
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(new Records(page).section).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  })
})
