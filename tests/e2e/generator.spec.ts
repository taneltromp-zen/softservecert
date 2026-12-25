import { test, expect, isoDays } from './support/fixtures'
import { Generator, OHIO_VISIT } from './support/app'

test.describe('certificate generator (signed out)', () => {
  test('the preview follows the form as it is filled in', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    for (const value of [OHIO_VISIT.business, OHIO_VISIT.client, OHIO_VISIT.machine, OHIO_VISIT.tech]) {
      await expect(gen.certificate).toContainText(value)
    }
    // Not issued yet: it says draft and has no QR code.
    await expect(gen.certificate).toContainText('Draft')
    await expect(gen.certificate.locator('img.cert-qr')).toHaveCount(0)
  })

  test('the service date starts at today', async ({ page, supa }) => {
    await page.goto('/#generator')
    await expect(new Generator(page).field(/^Date of service/)).toHaveValue(isoDays(0))
  })

  test('Ohio heat-treatment machines get a 14-day next due date and the cited rule', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.chooseState('Ohio')
    await expect(gen.form.getByRole('status')).toContainText('14')
    await expect(gen.field(/^Next due date \*/)).toHaveValue(isoDays(14))

    // A date typed by hand is kept when the state changes.
    await gen.field(/^Next due date \*/).fill(isoDays(10))
    await gen.chooseState('Pennsylvania')
    await expect(gen.field(/^Next due date \*/)).toHaveValue(isoDays(10))
  })

  test('a Canadian province prints its own rule, with no daily duty and no FDA basis', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.chooseState('Quebec')
    await expect(gen.form.getByRole('status')).toContainText('Provincial rule')
    await expect(gen.field(/^Next due date \*/)).toHaveValue(isoDays(14))
    await expect(gen.certificate).toContainText('Province')
    await expect(gen.certificate).toContainText('Quebec, Canada')
    await expect(gen.certificate).toContainText('MAPAQ')
    await expect(gen.certificate).toContainText('Canadian trade record')

    await gen.chooseState('Ontario')
    await gen.form.locator('#machineType').selectOption('standard')
    await expect(gen.form.getByRole('status')).toContainText('set it from the machine manual')
    await expect(gen.certificate).not.toContainText('Daily cleaning by the operator')
    await expect(gen.certificate).toContainText('O. Reg. 493/17')
  })

  test('states without their own number ask what the interval is based on, and print it', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    const basis = gen.form.locator('#intervalBasis')
    await gen.chooseState('Ohio')
    await expect(basis).toHaveValue('rule')
    await gen.chooseState('Texas')
    await expect(gen.form.locator('.rule-tag')).toContainText('State food code')
    await expect(gen.certificate).toContainText('25 Tex. Admin. Code § 228.1')
    await expect(gen.field(/^Next due date \*/)).toHaveValue(isoDays(14))
    await expect(basis).toHaveValue('')
    await expect(basis.locator('option', { hasText: 'State rule' })).toHaveCount(0)
    await expect(gen.certificate.getByRole('button', { name: 'Next due date based on: Add' })).toBeVisible()
    await basis.selectOption('manual')
    await gen.form.locator('#intervalRef').fill('p. 24')
    await expect(gen.certificate).toContainText('Machine manual · p. 24')

    // Standard machines have no such question.
    await gen.form.locator('#machineType').selectOption('standard')
    await expect(basis).toHaveCount(0)
  })

  test('a date past the limit warns until an approval is chosen', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.chooseState('Pennsylvania')
    const warning = gen.form.getByText('7 Pa. Code § 39.54 allows 14 days at most')
    await expect(warning).toHaveCount(0)
    await gen.form.locator('#nextdue').fill(isoDays(21))
    await expect(warning).toContainText('21 days after the service')
    // 21 days can't be printed as the state rule, so the basis is asked for again.
    await expect(gen.form.locator('#intervalBasis')).toHaveValue('')
    await gen.form.locator('#nextdue').fill(isoDays(14))
    await expect(gen.form.locator('#intervalBasis')).toHaveValue('rule')
    await gen.form.locator('#nextdue').fill(isoDays(21))
    await gen.form.locator('#intervalBasis').selectOption('nsf') // Pennsylvania has no NSF exception
    await expect(warning).toBeVisible()
    await gen.form.locator('#intervalBasis').selectOption('approval')
    await expect(warning).toHaveCount(0)
  })

  test('a failed lockout is flagged as a problem and has to be explained', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill(OHIO_VISIT)
    await gen.form.locator('#result').selectOption('ok')
    await gen.form.locator('#lockout').selectOption('fail')
    await expect(gen.form.locator('#result')).toHaveValue('deficient')
    await expect(gen.certificate).toContainText('PROBLEMS FOUND')
    await expect(gen.section.locator('.missing-note')).toContainText('1 required line is still blank')
    await gen.form.locator('#correctiveUs').fill('Relay replaced')
    await expect(gen.section.locator('.missing-note')).toHaveText('Every required line is filled in.')
  })

  test('a heat cycle nobody can read is recorded as such, and an old one is pointed out', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill({ ...OHIO_VISIT, heatCycle: isoDays(-3) })
    await expect(gen.form.getByText('asks for a heat cycle every 24 hours')).toBeVisible()
    await gen.form.getByRole('checkbox', { name: "The machine and log don't show it" }).check()
    await expect(gen.form.locator('#heatCycle')).toBeDisabled()
    await expect(gen.form.getByText('asks for a heat cycle every 24 hours')).toHaveCount(0)
    await expect(gen.certificate).toContainText('Not shown on machine or log')
    await expect(gen.section.locator('.missing-note')).toHaveText('Every required line is filled in.')
  })

  test('outside the US and Canada no rule is applied or cited', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.chooseState('Outside the US')
    await expect(gen.form.locator('#heatCycle')).toHaveCount(0)
    await expect(gen.certificate).toContainText('Trade record. Not a government form.')
    await expect(gen.certificate).not.toContainText('US trade record')
    await expect(gen.certificate).not.toContainText('Cleaning rule')
  })

  test('a deficient result asks what was wrong', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await expect(gen.form.locator('#correctiveUs')).toHaveCount(0)
    await gen.form.locator('#result').selectOption('deficient')
    await expect(gen.form.locator('#correctiveUs')).toBeVisible()
  })

  test('"Other" work can be ticked and described, and shows on the certificate', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await expect(gen.form.locator('#stepsOther')).toHaveCount(0)
    await gen.form.getByRole('checkbox', { name: 'Other' }).check()
    await expect(gen.form.locator('#stepsOther')).toBeFocused()
    await gen.form.locator('#stepsOther').fill('Replaced drive belt')
    await expect(gen.certificate).toContainText('Other: Replaced drive belt')
    await gen.form.getByRole('checkbox', { name: 'Other' }).uncheck()
    await expect(gen.form.locator('#stepsOther')).toHaveCount(0)
    await expect(gen.certificate).not.toContainText('Replaced drive belt')
  })

  test('blank required lines are counted and open their field', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    const note = gen.section.locator('.missing-note')
    await expect(note).toContainText('7 required lines are still blank')
    await gen.certificate.getByRole('button', { name: 'Client: Add' }).click()
    await expect(gen.field('Client name')).toBeFocused()
    await expect(gen.certificate.locator('.is-active')).toContainText('Client')

    await gen.fill(OHIO_VISIT) // Ohio also sets the next due date
    await expect(note).toHaveText('Every required line is filled in.')
    await expect(gen.certificate.locator('.cert-line.is-missing')).toHaveCount(0)

    // A filled line can be changed the same way.
    await gen.certificate.getByRole('button', { name: `Machine: ${OHIO_VISIT.machine}` }).click()
    await expect(gen.field('Machine / Asset ID')).toBeFocused()
  })

  test('a printed draft shows a dash, not the "Add" marks', async ({ page, supa }) => {
    await page.goto('/#generator')
    await page.emulateMedia({ media: 'print' })
    const line = new Generator(page).certificate.locator('.cert-line.is-missing').first()
    await expect(line.locator('.cert-add')).toBeHidden()
    await expect(line).toContainText('—')
  })

  test('signing in is offered to issue the certificate', async ({ page, supa }) => {
    await page.goto('/#generator')
    await page.getByRole('button', { name: 'Sign in to issue certificate' }).click()
    await expect(page.getByLabel('Your email')).toBeVisible()
  })

  test('the draft survives a reload (the sign-in link opens a new page)', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.fill({ client: 'Frosty Cones', machine: 'Carpigiani 191' })
    await gen.sign()
    await page.reload()
    await expect(page.getByText('We brought back the certificate you were filling in.')).toBeVisible()
    await expect(gen.field('Client name')).toHaveValue('Frosty Cones')
    await expect(gen.field('Machine / Asset ID')).toHaveValue('Carpigiani 191')
    await expect(gen.certificate.locator('.cert-signature img')).toBeVisible()

    await page.getByRole('button', { name: 'Clear the form' }).click()
    await expect(gen.field('Client name')).toHaveValue('')
    await page.reload()
    await expect(page.getByText('We brought back the certificate you were filling in.')).toHaveCount(0)
  })

  test('technician fields stay on one line when a label wraps', async ({ page, supa }) => {
    // Narrow enough that "Technician initials" takes two lines, wide enough for three columns.
    await page.setViewportSize({ width: 900, height: 900 })
    await page.goto('/#generator')
    const { form } = new Generator(page)
    await expect(form.locator('#techId')).toBeVisible()
    // Read in one go: the page may still be scrolling to #generator.
    const { heights, tops } = await form.evaluate((el) => {
      const ids = ['techId', 'initialsUs', 'phone']
      return {
        heights: ids.map((id) => el.querySelector(`label[for="${id}"]`)!.getBoundingClientRect().height),
        tops: ids.map((id) => el.querySelector(`#${id}`)!.getBoundingClientRect().top),
      }
    })
    expect(Math.max(...heights), 'one label wraps').toBeGreaterThan(Math.min(...heights))
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1)
  })

  test('"Build from scratch" shows the field builder', async ({ page, supa }) => {
    await page.goto('/#generator')
    const gen = new Generator(page)
    await gen.form.locator('#template').selectOption('custom')
    await expect(gen.field(/^Your business name/)).toBeVisible()
    await expect(gen.form.getByRole('button', { name: /add/i }).first()).toBeVisible()
  })
})

test.describe('EU hygiene record', () => {
  test('German page shows the operation choice and no US state picker', async ({ page, supa }) => {
    await page.goto('/de#generator')
    const gen = new Generator(page)
    await expect(gen.form.locator('#operation')).toBeVisible()
    await expect(gen.form.getByRole('combobox', { name: 'State' })).toHaveCount(0)
    await gen.field(/^Name des Kunden/).fill('Eiscafé Venezia')
    await expect(gen.certificate).toContainText('Eiscafé Venezia')

    // "How" holds four required answers: the line stays marked until all are given.
    await gen.form.locator('#sanitizer').fill('Peressigsäure')
    const how = gen.certificate.getByRole('button', { name: /^Wie: Peressigsäure/ })
    await expect(how).toHaveClass(/is-missing/)
    await how.click()
    await expect(gen.form.locator('#concentration')).toBeFocused()
  })
})
