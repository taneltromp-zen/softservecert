// Page objects: one place that knows how the site is laid out, so specs read
// like what a technician does ("fill the visit", "issue it").
import type { Page, Locator } from '@playwright/test'

export type Visit = {
  state?: string
  business?: string
  client?: string
  location?: string
  machine?: string
  tech?: string
}

export const OHIO_VISIT: Required<Visit> = {
  state: 'Ohio',
  business: 'CleanSwirl Sanitation',
  client: 'Sweet Scoops',
  location: 'Main St 12',
  machine: 'Taylor C709 SN 12345',
  tech: 'Alex Rivera',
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

  async fill(v: Visit) {
    if (v.state) await this.chooseState(v.state)
    if (v.business !== undefined) await this.field('Your business name').fill(v.business)
    if (v.client !== undefined) await this.field('Client name').fill(v.client)
    if (v.location !== undefined) await this.field(/^Location/).fill(v.location)
    if (v.machine !== undefined) await this.field('Machine / Asset ID').fill(v.machine)
    if (v.tech !== undefined) await this.field('Technician name').fill(v.tech)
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
  language(code: 'EN' | 'ES' | 'FR' | 'DE') {
    return this.page.getByRole('group', { name: 'Language' }).getByRole('button', { name: new RegExp(`^${code}`) })
  }
  signInButton() {
    return this.page.getByRole('button', { name: 'Sign in', exact: true })
  }
}
