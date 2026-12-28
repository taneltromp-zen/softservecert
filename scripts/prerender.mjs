// Writes static HTML for each language after `vite build`, so search engines and
// AI crawlers that don't run JavaScript (GPTBot, ClaudeBot, PerplexityBot) see the
// full page, and each language has its own URL, title, description and canonical.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { rulesPage, RULES_PATH } from './rules-page.mjs'
import { euRulesPage, euEnglishPage, EU_RULES_LANGS } from './eu-rules-pages.mjs'
import { RULES_PATHS, EU_RULES_EN } from './rules-i18n.mjs'
import { finishGuide, isGuide } from './guide-seo.mjs'
import { withNoTranslate } from './no-translate.mjs'
import { withVisitCount } from './visit-count.mjs'
import { homeMarkdown } from './home-markdown.mjs'
import { caEnglishPage, caFrenchPage, CA_RULES_EN, CA_RULES_FR } from './ca-rules-pages.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const { render, translations } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href)

const SITE = 'https://softservecert.com'
const LOCALES = { en: 'en_US', es: 'es_ES', fr: 'fr_FR', de: 'de_DE' }
const template = readFileSync(resolve(dist, 'index.html'), 'utf8')

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const json = (o) => JSON.stringify(o, null, 2).replace(/</g, '\\u003c')

function setMeta(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in index.html`)
  return html.replace(pattern, (_m, before) => `${before}${attr(value)}"`)
}

for (const lang of Object.keys(LOCALES)) {
  const t = translations[lang]
  const url = lang === 'en' ? `${SITE}/` : `${SITE}/${lang}`
  const title = t.metaTitle || t.heroTitle
  const desc = t.metaDescription

  const faq = []
  for (let i = 1; t[`faq${i}q`]; i++) {
    faq.push({ '@type': 'Question', name: t[`faq${i}q`], acceptedAnswer: { '@type': 'Answer', text: t[`faq${i}a`] } })
  }
  const faqLd = `<script type="application/ld+json">\n${json({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faq })}\n    </script>`

  let html = template
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${attr(title)}</title>`)
  html = setMeta(html, /(<meta name="description" content=")[^"]*"/, desc)
  html = setMeta(html, /(<link rel="canonical" href=")[^"]*"/, url)
  html = setMeta(html, /(<meta property="og:title" content=")[^"]*"/, title)
  html = setMeta(html, /(<meta property="og:description" content=")[^"]*"/, desc)
  html = setMeta(html, /(<meta property="og:url" content=")[^"]*"/, url)
  html = setMeta(html, /(<meta property="og:locale" content=")[^"]*"/, LOCALES[lang])
  html = setMeta(html, /(<meta name="twitter:title" content=")[^"]*"/, title)
  html = setMeta(html, /(<meta name="twitter:description" content=")[^"]*"/, desc)
  html = html.replace('</head>', `    ${faqLd}\n  </head>`)
  html = html.replace('<!--app-html-->', render(lang))

  const out = lang === 'en' ? resolve(dist, 'index.html') : resolve(dist, lang, 'index.html')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
  console.log(`prerendered /${lang === 'en' ? '' : lang} → ${out.replace(root + '/', '')}`)
}

// Static guide page: reuse the site's stylesheet, no JavaScript needed.
const cssTags = (template.match(/<link rel="stylesheet"[^>]*>/g) || []).join('\n    ')
const rulesOut = resolve(dist, RULES_PATH.slice(1), 'index.html')
mkdirSync(dirname(rulesOut), { recursive: true })
writeFileSync(rulesOut, rulesPage(cssTags))
console.log(`prerendered ${RULES_PATH} → ${rulesOut.replace(root + '/', '')}`)

// Spanish, French and German rules pages, one per country.
for (const lang of EU_RULES_LANGS) {
  const out = resolve(dist, RULES_PATHS[lang].slice(1), 'index.html')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, euRulesPage(lang, cssTags))
  console.log(`prerendered ${RULES_PATHS[lang]} → ${out.replace(root + '/', '')}`)
}

// English page with the EU-wide rules.
const euOut = resolve(dist, EU_RULES_EN.slice(1), 'index.html')
mkdirSync(dirname(euOut), { recursive: true })
writeFileSync(euOut, euEnglishPage(cssTags))
console.log(`prerendered ${EU_RULES_EN} → ${euOut.replace(root + '/', '')}`)

// Canada pages: English (by province) and French (Quebec first).
for (const [path, page] of [[CA_RULES_EN, caEnglishPage], [CA_RULES_FR, caFrenchPage]]) {
  const out = resolve(dist, path.slice(1), 'index.html')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, page(cssTags))
  console.log(`prerendered ${path} → ${out.replace(root + '/', '')}`)
}

// Static info pages copied from public/: share tags, hreflang and structured data.
let guides = 0
for (const entry of readdirSync(dist, { recursive: true })) {
  const rel = String(entry).replaceAll('\\', '/')
  if (!rel.endsWith('/index.html')) continue
  const file = resolve(dist, rel)
  const html = readFileSync(file, 'utf8')
  if (!isGuide(html)) continue
  writeFileSync(file, finishGuide(html, `/${rel.replace(/\/index\.html$/, '')}`))
  guides++
}
console.log(`finished ${guides} info pages`)

// Every page: keep the browser from translating a language the visitor picked, and count the visit.
for (const entry of readdirSync(dist, { recursive: true })) {
  if (!String(entry).endsWith('.html')) continue
  const rel = String(entry).replaceAll('\\', '/')
  const file = resolve(dist, rel)
  writeFileSync(file, withVisitCount(withNoTranslate(readFileSync(file, 'utf8')), rel))
}

// Markdown copy of the English home page, served by middleware.js to AI agents that ask for it.
writeFileSync(resolve(dist, 'index.md'), homeMarkdown(translations.en, readFileSync(resolve(dist, 'llms.txt'), 'utf8')))

rmSync(resolve(root, 'dist-ssr'), { recursive: true, force: true })
