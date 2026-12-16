import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { translations } from './translations'

// Used only at build time (scripts/prerender.mjs) to write static HTML for each
// language, so crawlers that don't run JavaScript still see the full page.
export function render(lang) {
  return renderToString(<App initialLang={lang} />)
}

export { translations }
