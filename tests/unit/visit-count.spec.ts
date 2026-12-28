import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { VISIT_TAG, withVisitCount } from '../../scripts/visit-count.mjs'

const source = readFileSync(new URL('../../public/analytics.js', import.meta.url), 'utf8')

/** Runs analytics.js as if on `hostname`; returns the scripts it added and what it queued. */
function run(hostname: string) {
  const added: { src?: string }[] = []
  const window: { vaq?: IArguments[] } = {}
  const document = { createElement: () => ({}), head: { appendChild: (s: { src?: string }) => added.push(s) } }
  vm.runInNewContext(source, { window, document, location: { hostname }, URL, URLSearchParams, Object })
  return { added, queue: (window.vaq ?? []).map((a) => Array.from(a)) }
}
const sent = (url: string) => {
  const [name, clean] = run('softservecert.com').queue[0] as [string, (e: object) => { type: string; url: string }]
  expect(name).toBe('beforeSend')
  return clean({ type: 'pageview', url })
}

test('counts on the live site only', () => {
  for (const host of ['softservecert.com', 'www.softservecert.com']) expect(run(host).added.map((s) => s.src)).toEqual(['/_vercel/insights/script.js'])
  for (const host of ['localhost', 'softservecert-git-main-quiet-elf.vercel.app', 'softservecert.com.example.org']) expect(run(host).added).toEqual([])
})

test('never sends a certificate code or a sign-in token', () => {
  expect(sent('https://softservecert.com/verify?id=SSC-1&code=SECRET').url).toBe('https://softservecert.com/verify')
  expect(sent('https://softservecert.com/es#access_token=SECRET&refresh_token=SECRET').url).toBe('https://softservecert.com/es')
})

test('keeps the ad tags, so ad visits can be told apart', () => {
  expect(sent('https://softservecert.com/?utm_source=google&utm_campaign=proof&gclid=abc&code=SECRET')).toEqual({ type: 'pageview', url: 'https://softservecert.com/?utm_source=google&utm_campaign=proof' })
})

test('the build adds the counter once, and not to the confirm page', () => {
  const page = '<html><head><title>x</title></head><body></body></html>'
  const once = withVisitCount(page, 'about.html')
  expect(once.split(VISIT_TAG)).toHaveLength(2)
  expect(withVisitCount(once, 'about.html')).toBe(once)
  expect(withVisitCount(page, 'auth/confirm.html')).toBe(page)
})
