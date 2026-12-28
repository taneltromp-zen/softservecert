// Adds the visit counter (public/analytics.js) to every public page, so a new page can't be forgotten.
// Left out: the sign-in confirmation page (its address holds a one-time token) and the not-found page.
const SKIP = new Set(['auth/confirm.html', '404.html'])
export const VISIT_TAG = '<script src="/analytics.js" defer></script>'

export function withVisitCount(html, path) {
  if (SKIP.has(path) || html.includes(VISIT_TAG)) return html
  if (!html.includes('</head>')) throw new Error(`visit-count: no </head> in ${path}`)
  return html.replace('</head>', () => `  ${VISIT_TAG}\n</head>`)
}
