// Finishes the static info pages (public/<slug>/index.html, public/<lang>/<slug>/)
// at build time, so each page file only holds its own text: short <title>, share
// tags, hreflang links to its translations, Article + BreadcrumbList data, a visible
// breadcrumb and About/Contact links. Pages themselves are hand-written HTML.
import { CONTACT, GUIDE_PAGES, FOOTER_TEXT, HOME, SITE } from '../src/footerText.js'
import { esc, json } from './rules-i18n.mjs'

export const TITLE_MAX = 65
const SUFFIX = ' — SoftServeCert'
const LOCALES = { en: 'en_US', es: 'es_ES', fr: 'fr_FR', de: 'de_DE' }
const MONTHS = [
  ['january', 'enero', 'janvier', 'januar'], ['february', 'febrero', 'février', 'februar'], ['march', 'marzo', 'mars', 'märz'],
  ['april', 'abril', 'avril'], ['may', 'mayo', 'mai'], ['june', 'junio', 'juin', 'juni'],
  ['july', 'julio', 'juillet', 'juli'], ['august', 'agosto', 'août'], ['september', 'septiembre', 'septembre'],
  ['october', 'octubre', 'octobre', 'oktober'], ['november', 'noviembre', 'novembre'], ['december', 'diciembre', 'décembre', 'dezember'],
]

export const isGuide = (html) => html.includes('<article class="sheet">') && html.includes('class="updated"')
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/** "Aktualisiert am 21. Dezember 2026. …" → "2026-12-21" */
export function pageDate(text) {
  const m = text.match(/(\d{1,2})\.?\s+(?:de\s+)?(\p{L}+)\s+(?:de\s+)?(\d{4})/u)
  const month = m ? MONTHS.findIndex((names) => names.includes(m[2].toLowerCase())) + 1 : 0
  if (!month) throw new Error(`guide-seo: no date in "${text}"`)
  return `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

function pick(html, re, what, path) {
  const m = html.match(re)
  if (!m) throw new Error(`guide-seo: ${path} has no ${what}`)
  return m[1]
}

// Goes where a page has <!-- guide-cta -->. Two readers: the technician, and the shop that hires one.
const SAMPLE = '/verify?id=SSC-DEMO-0042'
const CTA = {
  en: {
    title: 'Do you clean these machines for a living?',
    text: 'Give your client a numbered certificate after each visit. Your first 5 are free.',
    btn: 'Make a free certificate',
    shop: (a) => `Run the shop? Ask your technician for a certificate like ${a('this sample')}.`,
  },
  es: {
    title: '¿Se dedica a limpiar estas máquinas?',
    text: 'Entregue a su cliente un certificado numerado después de cada visita. Los 5 primeros son gratis.',
    btn: 'Crear un certificado gratis',
    shop: (a) => `¿El local es suyo? Pida a su técnico un certificado como ${a('este ejemplo')}.`,
  },
  fr: {
    title: 'Nettoyer ces machines, c’est votre métier ?',
    text: 'Remettez à votre client un certificat numéroté après chaque intervention. Les 5 premiers sont gratuits.',
    btn: 'Créer un certificat gratuit',
    shop: (a) => `Vous tenez l’établissement ? Demandez à votre technicien un certificat comme ${a('cet exemple')}.`,
  },
  de: {
    title: 'Reinigen Sie diese Maschinen beruflich?',
    text: 'Geben Sie Ihrem Kunden nach jedem Einsatz eine nummerierte Bescheinigung. Die ersten 5 sind kostenlos.',
    btn: 'Kostenlose Bescheinigung erstellen',
    shop: (a) => `Gehört Ihnen der Betrieb? Bitten Sie Ihren Techniker um eine Bescheinigung wie ${a('dieses Muster')}.`,
  },
}

export function guideCta(lang) {
  const c = CTA[lang]
  return `<section class="guide-cta" style="margin:28px 0;padding:20px;border:2px solid var(--stamp)">
      <h2 style="margin-top:0">${esc(c.title)}</h2>
      <p>${esc(c.text)}</p>
      <p><a href="${HOME[lang]}#generator" style="display:inline-block;padding:11px 18px;background:var(--stamp);color:#fff;font-weight:600;text-decoration:none">${esc(c.btn)}</a></p>
      <p style="margin-bottom:0">${c.shop((label) => `<a href="${SAMPLE}">${esc(label)}</a>`)}</p>
    </section>`
}

// Who stands behind the page, and where to report a mistake.
const WRITTEN_BY = {
  en: 'Written and kept up to date by SoftServeCert. Found a mistake? Write to',
  es: 'Texto escrito y actualizado por SoftServeCert. ¿Ha visto un error? Escriba a',
  fr: 'Page rédigée et tenue à jour par SoftServeCert. Vous avez vu une erreur ? Écrivez à',
  de: 'Geschrieben und gepflegt von SoftServeCert. Fehler gefunden? Schreiben Sie an',
}

// The free log files a page offers, so search engines and AI assistants see what they are.
const FILE_TYPES = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
function kitFiles(html, lang) {
  const name = html.match(/id="log-kit">\s*<h2>([^<]*)</)?.[1]
  return [...html.matchAll(/<a href="(\/downloads\/[^"]+\.(pdf|xlsx))" download>([^<]*)</g)].map(([, href, ext, label]) => ({
    '@type': 'DigitalDocument', name: decode(`${name} (${label})`), url: SITE + href, encodingFormat: FILE_TYPES[ext], inLanguage: lang, isAccessibleForFree: true,
  }))
}

export function finishGuide(html, path) {
  const lang = pick(html, /<html lang="([a-z]+)"/, 'lang', path)
  const f = FOOTER_TEXT[lang]
  const url = SITE + path
  const fullTitle = decode(pick(html, /<title>([^<]*)<\/title>/, 'title', path))
  const title = fullTitle.length > TITLE_MAX && fullTitle.endsWith(SUFFIX) ? fullTitle.slice(0, -SUFFIX.length) : fullTitle
  const desc = decode(pick(html, /<meta name="description" content="([^"]*)"/, 'description', path))
  const h1 = decode(pick(html, /<h1>([^<]*)<\/h1>/, 'h1', path))
  const modified = pageDate(pick(html, /class="updated">([^<]*)</, 'date', path))
  const home = SITE + HOME[lang]
  const org = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'SoftServeCert', url: `${SITE}/`, logo: `${SITE}/logo.png` }

  const files = kitFiles(html, lang)
  const image = SITE + (html.match(/src="(\/downloads\/log-preview[^"]*)"/)?.[1] ?? '/og-image.png')
  const versions = GUIDE_PAGES.map(([, paths]) => paths).find((paths) => Object.values(paths).includes(path))
  const alternates = versions && Object.keys(versions).length > 1
    ? [...Object.entries(versions), ['x-default', versions.en]].map(([code, p]) => `<link rel="alternate" hreflang="${code}" href="${SITE}${p}">`)
    : []

  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: h1, description: desc, inLanguage: lang,
    dateModified: modified, mainEntityOfPage: url, image, author: org, publisher: org,
    ...(files.length && { hasPart: files }),
  }
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [{ '@type': 'ListItem', position: 1, name: 'SoftServeCert', item: home }, { '@type': 'ListItem', position: 2, name: h1, item: url }],
  }
  const head = [
    ...alternates,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:url" content="${url}">`,
    '<meta property="og:type" content="article">',
    `<meta property="og:locale" content="${LOCALES[lang]}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">\n${json(article)}\n</script>`,
    `<script type="application/ld+json">\n${json(crumbs)}\n</script>`,
  ].join('\n')

  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace('</head>', () => `${head}\n</head>`)
    .replace('<!-- guide-cta -->', () => guideCta(lang))
    .replace('<h1>', () => `<p class="crumbs" style="color:var(--muted);font-size:.9rem"><a href="${HOME[lang]}">SoftServeCert</a> › ${esc(h1)}</p>\n    <h1>`)
    .replace('<div class="nav">', () => `<p class="written-by" style="color:var(--muted);font-size:.9rem">${WRITTEN_BY[lang]} <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>\n    <div class="nav">`)
    .replace(/(<div class="nav">[\s\S]*?)(\s*<\/div>)/, (_m, nav, end) => `${nav} · <a href="/about">${esc(f.about)}</a> · <a href="/contact">${esc(f.contact)}</a>${end}`)
}
