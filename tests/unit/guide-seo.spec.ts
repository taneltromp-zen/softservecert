import { test, expect } from '@playwright/test'
import { readdirSync, readFileSync } from 'node:fs'
import { finishGuide, isGuide, pageDate, TITLE_MAX } from '../../scripts/guide-seo.mjs'
import middleware from '../../middleware.js'

const guides = (readdirSync('public', { recursive: true }) as string[])
  .map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('/index.html'))
  .map((f) => ({ path: `/${f.replace(/\/index\.html$/, '')}`, html: readFileSync(`public/${f}`, 'utf8') }))
  .filter((g) => isGuide(g.html))

test.describe('info pages', () => {
  test('dates are read in all four languages', () => {
    expect(pageDate('Last updated 24 December 2026')).toBe('2026-12-24')
    expect(pageDate('Actualizado el 21 de diciembre de 2026. El intervalo')).toBe('2026-12-21')
    expect(pageDate('Mis à jour le 5 août 2026')).toBe('2026-08-05')
    expect(pageDate('Aktualisiert am 21. Dezember 2026')).toBe('2026-12-21')
  })

  test('every page gets a short title, share tags, valid structured data and its own canonical', () => {
    expect(guides.length).toBeGreaterThan(30)
    for (const { path, html } of guides) {
      const out = finishGuide(html, path)
      const title = out.match(/<title>([^<]*)</)![1]
      expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(TITLE_MAX)
      expect(out.match(/name="description" content="([^"]*)"/)![1].length, path).toBeLessThanOrEqual(170)
      expect(out).toContain(`<link rel="canonical" href="https://softservecert.com${path}">`)
      for (const tag of ['og:title', 'og:description', 'og:image']) expect(out, path).toContain(`property="${tag}"`)
      const types = [...out.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])['@type'])
      expect(types, path).toEqual(expect.arrayContaining(['Article', 'BreadcrumbList']))
      expect(out, path).toContain('href="/about"')
    }
  })

  test('translated pages point at each other', () => {
    const de = guides.find((g) => g.path === '/de/haccp-soft-serve')!
    const out = finishGuide(de.html, de.path)
    for (const p of ['/haccp-soft-serve', '/es/haccp-soft-serve', '/fr/haccp-soft-serve', '/de/haccp-soft-serve']) {
      expect(out).toContain(`href="https://softservecert.com${p}">`)
    }
    expect(out).toContain('hreflang="x-default"')
  })

  test('pages with a free log kit describe the files to search engines and point the files back at the page', () => {
    const headers = JSON.parse(readFileSync('vercel.json', 'utf8')).headers as { source: string; headers: { key: string; value: string }[] }[]
    const kits = guides.filter((g) => g.html.includes('id="log-kit"'))
    expect(kits.map((g) => g.path).sort()).toEqual(['/de/reinigungscheckliste-soft-serve', '/es/lista-limpieza-soft-serve', '/fr/liste-nettoyage-soft-serve', '/soft-serve-cleaning-checklist'])
    for (const { path, html } of kits) {
      const out = finishGuide(html, path)
      const article = [...out.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((d) => d['@type'] === 'Article')
      expect(article.hasPart.length, path).toBeGreaterThanOrEqual(2)
      for (const file of article.hasPart) {
        const name = file.url.replace('https://softservecert.com', '')
        expect(readFileSync(`public${name}`).length, name).toBeGreaterThan(1000)
        const rule = headers.find((h) => h.source.startsWith('/downloads/') && name.startsWith(h.source.replace('(.*)', '')))
        expect(rule?.headers[0].value, name).toBe(`<https://softservecert.com${path}>; rel="canonical"`)
      }
    }
  })

  test('the sitemap lists only pages search engines may index', () => {
    const map = readFileSync('public/sitemap.xml', 'utf8')
    expect(map).not.toMatch(/\/verify<|\?template=/)
    for (const { path } of guides) expect(map, path).toContain(`<loc>https://softservecert.com${path}</loc>`)
  })

  test('the sitemap date of a page is the date the page shows', () => {
    const map = readFileSync('public/sitemap.xml', 'utf8')
    for (const { path, html } of guides) {
      const entry = map.split('<url>').find((e) => e.includes(`<loc>https://softservecert.com${path}</loc>`))
      expect(entry, path).toContain(`<lastmod>${pageDate(html.match(/class="updated">([^<]*)</)![1])}</lastmod>`)
    }
  })

  test('every info page is listed in llms.txt', () => {
    const llms = readFileSync('public/llms.txt', 'utf8')
    for (const { path } of guides) expect(llms, path).toContain(`https://softservecert.com${path})`)
  })
})

test.describe('Markdown for AI agents', () => {
  const realFetch = globalThis.fetch
  test.afterEach(() => { globalThis.fetch = realFetch })
  const get = (path: string, accept: string) => middleware(new Request(`https://softservecert.com${path}`, { headers: { accept } }))

  test('browsers get the normal site', async () => {
    globalThis.fetch = () => { throw new Error('must not fetch') }
    expect(await get('/', 'text/html,*/*')).toBeUndefined()
    expect(await get('/nope', '*/*')).toBeUndefined()
  })

  test('the home page and a missing page come back as Markdown', async () => {
    globalThis.fetch = (async (url: URL) => new Response(url.pathname === '/index.md' ? '# Home' : null, { status: url.pathname === '/nope' ? 404 : 200 })) as typeof fetch
    const home = (await get('/', 'text/markdown'))!
    expect(home.status).toBe(200)
    expect(home.headers.get('content-type')).toContain('text/markdown')
    expect(home.headers.get('vary')).toBe('Accept')
    expect(await home.text()).toBe('# Home')
    const missing = (await get('/nope', 'text/markdown'))!
    expect(missing.status).toBe(404)
    expect(await missing.text()).toContain('llms.txt')
    expect(await get('/privacy', 'text/markdown')).toBeUndefined()
  })
})
