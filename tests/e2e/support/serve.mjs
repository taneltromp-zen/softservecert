// Serves the production build (dist/) with the same rewrites Vercel applies
// from vercel.json, so E2E tests see /verify, /de and the rules page as users do.
// Usage: node tests/e2e/support/serve.mjs [port]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const dist = join(root, 'dist')
const port = Number(process.argv[2] || process.env.PORT || 4173)
const { rewrites = [], redirects = [], headers = [] } = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'))

// vercel.json sources use path-to-regexp style; these only need literal paths and (.*).
const rules = rewrites.map(({ source, destination }) => ({
  re: new RegExp(`^${source.split('(.*)').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*)')}$`),
  destination,
}))

// The security headers Vercel sends on every page, so a CSP that breaks the app fails the tests.
const siteHeaders = Object.fromEntries(
  headers.filter((h) => h.source === '/(.*)').flatMap((h) => h.headers.map(({ key, value }) => [key, value])),
)

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

async function file(path) {
  const full = normalize(join(dist, path))
  if (!full.startsWith(dist)) return null
  try {
    const s = await stat(full)
    if (s.isDirectory()) return file(join(path, 'index.html'))
    return { full, body: await readFile(full) }
  } catch {
    return null
  }
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  // Vercel applies redirects before anything else (literal sources only here).
  const moved = redirects.find((r) => r.source === pathname)
  if (moved) {
    res.writeHead(moved.permanent ? 308 : 307, { Location: moved.destination })
    return res.end()
  }
  // Vercel serves a real file first, then applies rewrites, then 404s.
  let hit = pathname !== '/' && (await file(decodeURIComponent(pathname)))
  if (!hit) {
    const rule = rules.find((r) => r.re.test(pathname))
    hit = await file(rule ? rule.destination : pathname)
  }
  if (!hit) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    return res.end('Not found')
  }
  res.writeHead(200, { ...siteHeaders, 'Content-Type': TYPES[extname(hit.full)] || 'application/octet-stream' })
  res.end(hit.body)
}).listen(port, () => console.log(`serving dist/ on http://localhost:${port}`))
