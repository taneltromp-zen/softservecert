# SoftServeCert MVP

Simple static landing + certificate generator + public verification page.

## Deploy to Vercel

1. Go to vercel.com/new
2. Import this GitHub repository
3. Deploy (no build settings needed)
4. Your site will be live immediately

## Files

- `index.html` — main app (certificate generator)
- `verify.html` — public verification page
- `logo.jpg` — logo
- `vercel.json` — basic config

No build step required. Pure static HTML.
## Regulatory basis (US)

SoftServeCert produces cleaning **service records** for soft-serve machines. There is no government-issued soft-serve cleaning certificate in the US; the record supports the operator's duties under the state food code (based on the FDA Food Code § 4-602.11), state frozen-dessert rules and NSF/ANSI 6.

Sources, state-by-state Food Code editions and the states with specific dispensing-freezer rules (OH, PA, CT, VT, MA, CA, NC and others): [docs/US-REGULATIONS.md](docs/US-REGULATIONS.md).

## SEO and AI-search pieces

- `scripts/guide-seo.mjs` finishes every info page in `public/` at build time (share tags, hreflang, structured data, breadcrumb). Page files only hold their own text, a `<title>`, a description and a "Last updated" date.
- `middleware.js` gives the home page and the not-found message as Markdown to AI agents that send `Accept: text/markdown`.
- `public/sitemap.xml` lists only pages search engines may index. `tests/unit/guide-seo.spec.ts` checks all of this.
