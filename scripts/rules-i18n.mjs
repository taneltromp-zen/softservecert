// Shared parts of the cleaning-rules pages: one page per language, each about the
// rules where that language's visitors work (US for English, then Spain, France,
// Germany). The pages link to each other with hreflang so search engines show
// the right one, and a visitor who picked a language on the site is sent to that
// language's page instead of seeing another country's rules.

import { FOOTER_TEXT, LANG_NAMES as FOOTER_LANG_NAMES, shareLinks, rulePagesFor, guidePagesFor, EU_RULES_EN, shareIconSvg, CONTACT } from '../src/footerText.js'

export { EU_RULES_EN }

export const SITE = 'https://softservecert.com'

export const RULES_PATHS = {
  en: '/us-soft-serve-cleaning-rules',
  es: '/es/normas-limpieza-maquinas-helado-soft',
  fr: '/fr/regles-nettoyage-machines-glace-italienne',
  de: '/de/softeis-maschinen-reinigung-vorschriften',
}

export const HOME_PATHS = { en: '/', es: '/es', fr: '/fr', de: '/de' }

const LANG_NAMES = {
  en: 'English, United States rules',
  es: 'Español, normas de España',
  fr: 'Français, règles en France',
  de: 'Deutsch, Vorschriften in Deutschland',
}

// Same flags as the site's language switch (src/App.jsx), as plain SVG markup.
const FLAGS = {
  en: '<svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 19 10" aria-hidden="true"><rect width="19" height="10" fill="#b22234"/>'
    + [1, 3, 5, 7, 9, 11].map((y) => `<rect y="${(y * 10) / 13}" width="19" height="${10 / 13}" fill="#fff"/>`).join('')
    + `<rect width="7.6" height="${(7 * 10) / 13}" fill="#3c3b6e"/></svg>`,
  es: '<svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 3 2" aria-hidden="true"><rect width="3" height="2" fill="#aa151b"/><rect y="0.5" width="3" height="1" fill="#f1bf00"/></svg>',
  fr: '<svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#002654"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce1126"/></svg>',
  de: '<svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 5 3" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
}

const NAV = {
  en: { gen: 'Generator', pricing: 'Pricing', lang: 'Language' },
  es: { gen: 'Generador', pricing: 'Precios', lang: 'Idioma' },
  fr: { gen: 'Générateur', pricing: 'Tarifs', lang: 'Langue' },
  de: { gen: 'Generator', pricing: 'Preise', lang: 'Sprache' },
}

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const json = (o) => JSON.stringify(o, null, 2).replace(/</g, '\\u003c')

/** hreflang links between the four rules pages; English (US) is the default. */
export function alternateLinks() {
  const links = Object.entries(RULES_PATHS).map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${SITE}${path}" />`)
  links.push(`<link rel="alternate" hreflang="x-default" href="${SITE}${RULES_PATHS.en}" />`)
  return links.join('\n    ')
}

/**
 * Runs before the page paints: if the visitor picked another language on the site
 * (saved as 'ssc-lang', the same key the app uses), go to that language's rules page.
 * Crawlers keep no saved choice, so every page stays indexable.
 */
export function languageRedirect(lang) {
  return `<script>(function(){var p=${JSON.stringify(RULES_PATHS)};try{var c=localStorage.getItem('ssc-lang');if(c&&c!=='${lang}'&&p[c])location.replace(p[c]+location.hash)}catch(e){}})()</script>`
}

/** Header with the site nav and a language switch that links to the other rules pages. */
export function header(lang, markCurrent = true) {
  const n = NAV[lang]
  const home = HOME_PATHS[lang]
  const homeHash = home === '/' ? '/' : home
  const links = Object.keys(RULES_PATHS).map((code) => {
    const current = markCurrent && code === lang ? ' aria-current="page"' : ''
    return `<a href="${RULES_PATHS[code]}" hreflang="${code}" lang="${code}" data-lang="${code}"${current}><span class="flag">${FLAGS[code]}</span>${code.toUpperCase()}<span class="sr-only">, ${esc(LANG_NAMES[code])}</span></a>`
  }).join('')
  return `<header class="site-header"><div class="container header-inner">
      <a class="logo" href="${home}"><img src="/logo.svg" alt="" width="32" height="32" /><span>SoftServeCert</span></a>
      <div class="guide-tools">
        <nav class="nav" aria-label="Main navigation"><a class="nav-link" href="${homeHash}#generator">${esc(n.gen)}</a><a class="nav-link" href="${homeHash}#pricing">${esc(n.pricing)}</a></nav>
        <div class="lang-switch" translate="no" role="group" aria-label="${esc(n.lang)}">${links}</div>
      </div>
    </div></header>`
}

/** Clicking a language link saves the choice, so the site and the rules pages agree. */
export function languageSaveScript() {
  return `<script>document.querySelectorAll('.lang-switch a[data-lang], .guide a[data-lang]').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('ssc-lang',a.getAttribute('data-lang'))}catch(e){}})})</script>`
}

/** Same footer as the app (src/App.jsx SiteFooter), as static HTML. */
export function footer(lang, currentPath = RULES_PATHS[lang]) {
  const f = FOOTER_TEXT[lang]
  const home = HOME_PATHS[lang]
  const hash = (id) => (home === '/' ? `/#${id}` : `${home}#${id}`)
  const langs = Object.keys(HOME_PATHS).map((code) => `<li><a href="${HOME_PATHS[code]}" hreflang="${code}" lang="${code}" data-lang="${code}"${code === lang ? ' aria-current="page"' : ''}>${esc(FOOTER_LANG_NAMES[code])}</a></li>`).join('')
  const rules = rulePagesFor(lang).map(([key, pageLang, path]) => `<li><a href="${path}" hreflang="${pageLang}"${pageLang === lang ? '' : ` data-lang="${pageLang}"`}${path === currentPath ? ' aria-current="page"' : ''}>${esc(f.rulesLinks[key])}</a></li>`).join('')
  const guides = guidePagesFor(lang).map(([key, path, pageLang]) => `<li><a href="${path}" hreflang="${pageLang}">${esc(f.guideLinks[key])}</a></li>`).join('')
  const share = shareLinks(lang).map(([name, href, key]) => `<li><a href="${esc(href)}"${href.startsWith('mailto:') ? '' : ' target="_blank"'} rel="noopener noreferrer nofollow">${shareIconSvg(key)}<span class="share-label">${esc(name)}</span></a></li>`).join('')
  return `<footer class="site-footer"><div class="container footer-inner">
      <div class="footer-brand">
        <a class="logo" href="${home}"><img src="/logo.svg" alt="" width="32" height="32" /><span>SoftServeCert</span></a>
        <p>${esc(f.tagline)}</p>
        <p class="footer-contact"><a href="mailto:${esc(CONTACT)}">${esc(f.contact)}${lang === 'fr' ? ' : ' : ': '}${esc(CONTACT)}</a></p>
      </div>
      <nav class="footer-cols" aria-label="${esc(f.product)}">
        <div><h2 class="footer-h">${esc(f.product)}</h2><ul><li><a href="${hash('generator')}">${esc(f.generator)}</a></li><li><a href="${hash('pricing')}">${esc(f.pricing)}</a></li><li><a href="${hash('faq')}">${esc(f.faq)}</a></li><li><a href="/verify">${esc(f.verify)}</a></li></ul></div>
        <div><h2 class="footer-h">${esc(f.rules)}</h2><ul>${rules}</ul></div>
        <div><h2 class="footer-h">${esc(f.guides)}</h2><ul>${guides}</ul></div>
        <div><h2 class="footer-h">${esc(f.language)}</h2><ul class="footer-langs" translate="no">${langs}</ul></div>
      </nav>
      <div class="footer-share">
        <h2 class="footer-h">${esc(f.share)}</h2>
        <ul>${share}<li><button type="button" aria-live="polite" data-copy="${SITE}${home === '/' ? '/' : home}" data-copied="${esc(f.copied)}">${shareIconSvg('copy')}<span class="share-label">${esc(f.copy)}</span></button></li></ul>
      </div>
      <p class="footer-legal"><span>© 2026 SoftServeCert</span> <span>${esc(f.disclaimer)}</span> <a href="/about">${esc(f.about)}</a> <a href="/contact">${esc(f.contact)}</a> <a href="/privacy">${esc(f.privacy)}</a> <a href="/terms">${esc(f.terms)}</a></p>
    </div></footer>
    <script>document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){navigator.clipboard&&navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function(){var s=b.querySelector('span'),t=s.textContent;s.textContent=b.getAttribute('data-copied');b.classList.add('is-copied');setTimeout(function(){s.textContent=t;b.classList.remove('is-copied')},2000)})})});document.querySelectorAll('.footer-cols a[data-lang]').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('ssc-lang',a.getAttribute('data-lang'))}catch(e){}})})</script>`
}
