// Builds /us-soft-serve-cleaning-rules: a static, sourced guide to how often soft-serve
// and frozen-yogurt machines must be cleaned in the US. Plain HTML so search engines
// and AI assistants can read and cite it. Facts come from src/stateRules.js and
// docs/US-REGULATIONS.md; update both together.
import { STATES, ruleFor, FDA_CODE_URL } from '../src/stateRules.js'
import { SITE, RULES_PATHS, esc, json, alternateLinks, languageRedirect, header, languageSaveScript, footer } from './rules-i18n.mjs'

export const RULES_PATH = RULES_PATHS.en
const UPDATED = '2026-12-25'

const FAQ = [
  ['How often does a soft-serve machine have to be cleaned?',
    'A standard soft-serve or frozen-yogurt machine is taken apart, cleaned and sanitized every day it is used. Heat-treatment machines, which pasteurize the mix inside the machine every 24 hours, can usually go up to 14 days between full cleanings, and longer only with NSF/ANSI 6 certification for that interval or written approval from the health department.'],
  ['Which rule sets the cleaning interval?',
    'Most US states base their retail food rules on an edition of the FDA Food Code. Section 4-602.11 requires food-contact equipment to be cleaned at least every 4 hours, or every 24 hours for equipment held at 41°F (5°C) or below. Some states add their own dispensing-freezer rules, for example Ohio Adm. Code 3717-1-08.1 and 7 Pa. Code § 39.54.'],
  ['Is there an official soft-serve cleaning certificate?',
    'No. No US federal or state agency issues or licenses a soft-serve cleaning certificate. The food business holds the legal duty to clean. A technician\'s certificate of service is a record of what was cleaned, when, how and by whom, which the operator can show an inspector.'],
  ['What records do inspectors ask for?',
    'It depends on the state. Ohio requires a daily heat-cycle log for heat-treatment freezers, kept for 90 days. Massachusetts treats soft-serve shops as frozen-dessert manufacturers and requires one dairy product to be lab-tested every month. A dated cleaning record with the machine serial number, the sanitizer and its strength, and the technician\'s name answers the usual questions.'],
]

// The state rules are written for the form; drop the sentences that talk to the form user.
const guideText = (t) => t.replace(/; 14 days is pre-filled[^.]*\./, '.').replace(/ Enter the approved interval[^.]*\./, '')

function verifiedRows() {
  const rows = []
  for (const [code, name] of STATES) {
    const std = ruleFor(code, 'standard')
    if (!std.verified) continue
    const heat = ruleFor(code, 'heat')
    rows.push(`<tr><th scope="row">${esc(name)}</th><td>${esc(guideText(std.text))}</td><td>${esc(guideText(heat.text))}</td><td><a href="${esc(std.url)}">${esc(std.cite)}</a></td></tr>`)
  }
  return rows.join('\n          ')
}

function editionRows() {
  return STATES.map(([code, name, ed]) => {
    const r = ruleFor(code, 'standard')
    const source = r.verified ? 'See the table above' : r.checked ? `<a href="${esc(r.url)}">${esc(r.cite)}</a>` : 'Cleaning section not checked yet'
    return `<tr><th scope="row">${esc(name)}</th><td>${ed ? esc(ed) : 'Own code'}</td><td>${source}</td></tr>`
  }).join('\n          ')
}

export function rulesPage(assetTags) {
  const url = SITE + RULES_PATH
  const title = 'Soft-Serve Machine Cleaning Rules by US State (2026) — SoftServeCert'
  const desc = 'US soft-serve cleaning rules: daily for standard machines, up to 14 days for heat-treatment machines. FDA Food Code 4-602.11 and state rules, with sources.'
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Soft-serve machine cleaning rules by US state',
    description: desc,
    inLanguage: 'en-US',
    datePublished: '2026-12-17',
    dateModified: UPDATED,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: 'SoftServeCert', url: SITE + '/' },
    publisher: { '@type': 'Organization', name: 'SoftServeCert', logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } },
    image: SITE + '/og-image.png',
    citation: [FDA_CODE_URL, 'https://codes.ohio.gov/ohio-administrative-code/rule-3717-1-08.1', 'https://www.law.cornell.edu/regulations/pennsylvania/7-Pa-Code-SS-39-54', 'https://www.fda.gov/media/195946/download'],
  }
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'SoftServeCert', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Cleaning rules by state', item: url },
  ] }

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${url}" />
    ${alternateLinks()}
    ${languageRedirect('en')}
    <link rel="icon" href="/logo.svg" type="image/svg+xml" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:image" content="${SITE}/og-image.png" />
    <meta property="og:url" content="${url}" />
    <meta property="og:type" content="article" />
    <meta name="twitter:card" content="summary_large_image" />
    ${assetTags}
    <script type="application/ld+json">
${json(article)}
    </script>
    <script type="application/ld+json">
${json(faq)}
    </script>
    <script type="application/ld+json">
${json(crumbs)}
    </script>
  </head>
  <body>
    ${header('en')}
    <main class="guide container narrow">
      <div data-rules-search></div>
      <p class="guide-crumbs"><a href="/">SoftServeCert</a> › Cleaning rules by state</p>
      <h1>Soft-serve machine cleaning rules by US state</h1>
      <p class="guide-meta">Updated <time datetime="${UPDATED}">25 December 2026</time>. Research summary from official codes, not legal advice. Your local health department enforces these rules and can ask for more.</p>

      <h2>Short answer</h2>
      <ul class="guide-facts">
        <li><strong>Standard machines: every day.</strong> Taken apart, washed, rinsed and sanitized each day of use. The FDA Food Code (§ 4-602.11) allows at most 24 hours between cleanings for equipment held at 41°F (5°C) or below, and 4 hours otherwise.</li>
        <li><strong>Heat-treatment machines: up to 14 days.</strong> The machine heats the mix to at least 150°F (66°C) for 30 minutes every 24 hours. Ohio and Pennsylvania then allow a full cleaning at least every 14 days, with a lockout that stops dispensing if a cycle or cleaning is missed.</li>
        <li><strong>Longer than 14 days</strong> only where the machine's serial number is NSF/ANSI 6 certified for that interval, or the health department approved it in writing.</li>
        <li><strong>No official certificate exists.</strong> No US agency issues or licenses a soft-serve cleaning certificate. The food business holds the duty to clean; a technician's certificate of service is the record that shows it was done.</li>
      </ul>

      <h2>States with their own soft-serve rules</h2>
      <p>${STATES.filter(([c]) => ruleFor(c, 'standard').verified).length} states have a dispensing-freezer or frozen-dessert rule we checked against the official text. For the others we found no soft-serve rule, so their general food code applies.</p>
      <div class="guide-scroll"><table class="fields-table guide-table">
        <thead><tr><th scope="col">State</th><th scope="col">Standard machine</th><th scope="col">Heat-treatment machine</th><th scope="col">Source</th></tr></thead>
        <tbody>
          ${verifiedRows()}
        </tbody>
      </table></div>

      <h2>Every other state: the food code, § 4-602.11</h2>
      <p>Soft-serve mix is a time/temperature control for safety (TCS) food, so food-contact parts are cleaned at least every 24 hours when held at 41°F or below. Heat-treatment machines can run up to 14 days when the manufacturer specifies it and the local health department accepts it. States adopt different editions of the <a href="${FDA_CODE_URL}">FDA Food Code</a>; the edition in force comes from <a href="https://www.fda.gov/media/195946/download">FDA's 2025 adoption report</a> or the state's own rule. We read the rule linked for each state on 25 December 2026. None sets a number of days for heat-treatment machines.</p>
      <div class="guide-scroll"><table class="fields-table guide-table guide-editions">
        <thead><tr><th scope="col">State</th><th scope="col">Food Code edition</th><th scope="col">State rule</th></tr></thead>
        <tbody>
          ${editionRows()}
        </tbody>
      </table></div>

      <p>Need a log to fill in? Download our <a href="/soft-serve-cleaning-checklist#log-kit">free printable cleaning log</a> (PDF and Excel).</p>

      <h2>Questions</h2>
      ${FAQ.map(([q, a]) => `<h3>${esc(q)}</h3>\n      <p>${esc(a)}</p>`).join('\n      ')}

      <h2>Sources</h2>
      <ul class="guide-sources">
        <li><a href="${FDA_CODE_URL}">FDA Food Code</a> (model code; § 4-602.11 cleaning frequency, § 4-205.10 equipment certification)</li>
        <li><a href="https://www.fda.gov/media/195946/download">FDA Food Code adoption report, 2025</a></li>
        <li><a href="https://codes.ohio.gov/ohio-administrative-code/rule-3717-1-08.1">Ohio Adm. Code 3717-1-08.1</a>, heat treatment dispensing freezers</li>
        <li><a href="https://www.law.cornell.edu/regulations/pennsylvania/7-Pa-Code-SS-39-54">7 Pa. Code § 39.54</a>, dispensing freezers</li>
        <li><a href="https://www.nsf.org/standards-development/standards-portfolio/food-equipment-standards">NSF/ANSI 6</a>, dispensing freezers</li>
      </ul>

      <section class="guide-cta">
        <h2>Have the record ready before the inspector asks</h2>
        <p>SoftServeCert fills in your state's interval, lists the cleaning steps, and gives each certificate a number and a QR code an inspector can check.</p>
        <p><a class="btn" href="/#generator">Try the generator</a></p>
      </section>
    </main>
    ${footer('en')}
    ${languageSaveScript()}
    <script src="/rules-search.js" defer></script>
  </body>
</html>
`
}
