import { test, expect, isoDays } from './support/fixtures'
import { Records } from './support/app'

test.describe('old certificate uploads (signed in)', () => {
  test('an uploaded PDF is filed under its machine and counts for the due list', async ({ page, signedIn }) => {
    await page.goto('/')
    const rec = new Records(page)
    await rec.open()
    await rec.section.getByRole('button', { name: 'Upload old certificates' }).first().click()
    const panel = page.locator('.upload-panel')

    await panel.getByLabel(/^Client/).fill('Sweet Scoops')
    await panel.getByLabel(/^Location/).fill('Main St 12')
    await panel.getByLabel(/^Machine \/ Asset ID/).fill('Taylor Z')
    await panel.locator('input[type=file]').setInputFiles({
      name: 'old-cert-2025.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%e2e\n'),
    })
    await panel.getByLabel(/^Service date/).fill(isoDays(-10))
    await panel.getByLabel(/^Next due/).fill(isoDays(4))
    await panel.getByLabel('Old certificate number').fill('PAPER-17')
    await panel.getByRole('button', { name: 'Upload 1 file' }).click()
    await expect(page.getByText('1 file uploaded.')).toBeVisible()

    // File goes into the technician's own folder; the row points at it.
    const [file] = [...signedIn.files.keys()]
    expect(file).toMatch(new RegExp(`^${signedIn.user.id}/[0-9a-f-]{36}\\.pdf$`))
    const [row] = signedIn.requests('POST', '/rest/v1/uploaded_records')
    expect(row.body).toMatchObject({ client: 'Sweet Scoops', machine: 'Taylor Z', old_number: 'PAPER-17', file_path: file, mime: 'application/pdf', nextdue: isoDays(4) })

    await rec.tab('History').click()
    await expect(rec.section.getByRole('heading', { name: /Taylor Z/ })).toContainText('1 visit')
    await expect(rec.section.getByText('Uploaded', { exact: true })).toBeVisible()
    await rec.tab('Due').click()
    await expect(rec.dueItem('Taylor Z')).toContainText('Due in 4 days')
  })

  test('files over 15 MB are refused before uploading', async ({ page, signedIn }) => {
    await page.goto('/')
    await (await new Records(page).open()).section.getByRole('button', { name: 'Upload old certificates' }).first().click()
    await page.locator('.upload-panel input[type=file]').setInputFiles({
      name: 'huge.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(15 * 1024 * 1024 + 1),
    })
    await expect(page.getByText('huge.pdf is over 15 MB.')).toBeVisible()
    expect(signedIn.files.size).toBe(0)
  })
})
