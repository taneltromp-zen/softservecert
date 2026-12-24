// Vercel Routing Middleware. AI agents that send "Accept: text/markdown" get the home
// page, and the not-found message, as Markdown. Everyone else gets the normal site.
export const config = {
  // Pages only: skip built assets, API routes and anything with a file extension.
  matcher: ['/', '/((?!api/|assets/|.*\\.).*)'],
}

const MARKDOWN = { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept' }

const NOT_FOUND = `# Page not found

This address doesn't exist on SoftServeCert.

- [Home](https://softservecert.com/)
- [All pages, for AI agents](https://softservecert.com/llms.txt)
- [Sitemap](https://softservecert.com/sitemap.xml)
`

export default async function middleware(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return
  if (!(request.headers.get('accept') || '').includes('text/markdown')) return
  const url = new URL(request.url)
  // These requests don't ask for Markdown, so they pass straight through above.
  if (url.pathname === '/') {
    const page = await fetch(new URL('/index.md', url), { headers: forward(request) })
    return page.ok ? new Response(await page.text(), { headers: MARKDOWN }) : undefined
  }
  const page = await fetch(url, { method: 'HEAD', headers: forward(request) })
  if (page.status === 404) return new Response(NOT_FOUND, { status: 404, headers: MARKDOWN })
}

// Keep the visitor's cookie so this also works on protected preview deployments.
function forward(request) {
  const cookie = request.headers.get('cookie')
  return { accept: 'text/html', ...(cookie ? { cookie } : {}) }
}
