// Page objects: one place that knows how the site is laid out, so specs read
// like what a technician does ("fill the visit", "issue it").
import type { Page, Locator } from '@playwright/test'
import { isoDays } from './fixtures'

export type Visit = {
  state?: string
  business?: string
  client?: string
  location?: string
  machine?: string
  tech?: string
  heatCycle?: string
  lockout?: 'pass' | 'fail' | 'untested'
  heatLog?: 'yes' | 'no'
  step?: string
  result?: 'ok' | 'deficient'
}

export const OHIO_VISIT: Required<Visit> = {
  state: 'Ohio',
  business: 'CleanSwirl Sanitation',
  client: 'Sweet Scoops',
  location: 'Main St 12',
  machine: 'Taylor C709 SN 12345',
  tech: 'Alex Rivera',
  // Ohio asks for these three on a heat-treatment machine.
  heatCycle: isoDays(0),
  lockout: 'pass',
  heatLog: 'yes',
  step: 'Old mix drained and thrown away',
  result: 'ok',
}

export class Generator {
  readonly section: Locator
  readonly form: Locator
  readonly certificate: Locator

  constructor(readonly page: Page) {
    this.section = page.locator('#generator')
    this.form = page.getByRole('form', { name: 'Certificate generation form' })
    this.certificate = page.locator('#print-certificate')
  }

  field(label: string | RegExp) {
    return this.form.getByLabel(label)
  }

  async chooseState(name: string) {
    const combo = this.form.getByRole('combobox', { name: 'State' })
    await combo.fill(name)
    await this.page.getByRole('option', { name: new RegExp(`^${name}`) }).first().click()
  }

  /** Tap buttons (radio buttons) for a short choice, e.g. choose('lockout', 'pass'). */
  option(name: string, value: string) {
    return this.form.locator(`input[type="radio"][name="${name}"][value="${value}"]`)
  }

  async choose(name: string, value: string) {
    await this.option(name, value).check()
  }

  /** The error shown under a field. */
  error(name: string) {
    return this.form.locator(`#err-${name}`)
  }

  async fill(v: Visit) {
    if (v.state) await this.chooseState(v.state)
    if (v.business !== undefined) await this.field('Your business name').fill(v.business)
    if (v.client !== undefined) await this.field('Client name').fill(v.client)
    if (v.location !== undefined) await this.field(/^Location/).fill(v.location)
    if (v.machine !== undefined) await this.field('Machine / Asset ID').fill(v.machine)
    if (v.tech !== undefined) await this.field('Technician name').fill(v.tech)
    if (v.heatCycle !== undefined) await this.form.locator('#heatCycle').fill(v.heatCycle)
    if (v.lockout) await this.choose('lockout', v.lockout)
    if (v.heatLog) await this.choose('heatLog', v.heatLog)
    // The custom form has neither.
    if (v.step && await this.form.locator('[data-field="steps"]').count()) await this.form.getByRole('checkbox', { name: v.step }).check()
    if (v.result && await this.option('result', v.result).isEnabled({ timeout: 1000 }).catch(() => false)) await this.choose('result', v.result)
  }

  /** Draws a short stroke on the signature pad. */
  async sign() {
    const pad = this.form.locator('canvas.sig-canvas')
    await pad.scrollIntoViewIfNeeded()
    const box = (await pad.boundingBox())!
    await this.page.mouse.move(box.x + 20, box.y + box.height / 2)
    await this.page.mouse.down()
    await this.page.mouse.move(box.x + 80, box.y + 10, { steps: 5 })
    await this.page.mouse.move(box.x + 140, box.y + box.height - 10, { steps: 5 })
    await this.page.mouse.up()
  }

  issueButton() {
    return this.page.getByRole('button', { name: 'Save and issue certificate' })
  }
}

export class Records {
  readonly section: Locator
  constructor(readonly page: Page) {
    this.section = page.locator('#records')
  }
  async open() {
    if (!(await this.section.isVisible())) {
      await this.page.getByRole('button', { name: 'My records' }).click()
      await this.section.waitFor({ state: 'visible' })
    }
    return this
  }
  tab(name: 'Due' | 'History') {
    return this.section.getByRole('tab', { name: new RegExp(`^${name}`) })
  }
  dueItem(machine: string) {
    return this.section.locator('.due-list > li').filter({ hasText: machine })
  }
}

export class Header {
  constructor(readonly page: Page) {}
  menuButton() {
    return this.page.getByRole('button', { name: 'Menu' })
  }
  /** One language button. On a computer, open the list with openLanguages() first. */
  language(code: 'EN' | 'ES' | 'FR' | 'DE') {
    return this.page.locator(`.lang-switch button[lang="${code.toLowerCase()}"]`)
  }
  async openLanguages() {
    await this.page.locator('.lang-toggle').click()
  }
  /** Computers: opens the account menu. Phones list the same items inside the Menu, so nothing to open. */
  async openAccountMenu() {
    const toggle = this.page.locator('.account-toggle')
    await toggle.waitFor({ state: 'attached' }) // the session loads after the page
    if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  }
  async signOut() {
    await this.openAccountMenu()
    await this.page.getByRole('button', { name: 'Sign out' }).click()
  }
  signInButton() {
    return this.page.getByRole('button', { name: 'Sign in', exact: true })
  }
}
