// Verifies the HTML files emitted by `npm run build`: every route shell must carry the exact
// title/description/canonical/og/twitter metadata derived from src/lib/routes.ts, with no
// unreplaced template tokens, and 404.html must stay noindex without a canonical link.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockRouteMeta, notFoundMeta, routeAliases, staticPageMeta } from '../src/lib/routes.ts'
import { resolveSiteOrigin } from './dna-runtime.mjs'
import { escapeHtml } from './route-html.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const origin = resolveSiteOrigin(process.env).replace(/\/+$/, '')
const catalog = JSON.parse(readFileSync(join(root, 'public/r/catalog.json'), 'utf8'))
const pages = staticPageMeta(catalog.items.length)

function checkFile(file, meta, { canonical = true, robots = 'index,follow', pathname = meta.path } = {}) {
  const full = join(dist, file)
  assert.ok(existsSync(full), `missing dist/${file}`)
  const html = readFileSync(full, 'utf8')
  const title = escapeHtml(meta.title)
  const description = escapeHtml(meta.description)
  const url = escapeHtml(`${origin}${pathname}`)
  assert.ok(html.includes(`<title>${title}</title>`), `${file}: title mismatch`)
  assert.ok(html.includes(`<meta name="description" content="${description}" />`), `${file}: description mismatch`)
  assert.ok(html.includes(`<meta name="robots" content="${robots}" />`), `${file}: robots mismatch`)
  assert.ok(html.includes(`<meta property="og:url" content="${url}" />`), `${file}: og:url mismatch`)
  assert.ok(html.includes(`<meta property="og:title" content="${title}" />`), `${file}: og:title mismatch`)
  assert.ok(html.includes(`<meta property="og:description" content="${description}" />`), `${file}: og:description mismatch`)
  assert.ok(html.includes(`<meta name="twitter:title" content="${title}" />`), `${file}: twitter:title mismatch`)
  assert.ok(html.includes(`<meta name="twitter:description" content="${description}" />`), `${file}: twitter:description mismatch`)
  if (canonical) assert.ok(html.includes(`<link rel="canonical" href="${url}" />`), `${file}: canonical mismatch`)
  else assert.ok(!html.includes('rel="canonical"'), `${file}: must not carry a canonical link`)
  assert.ok(!html.includes('__SITE_ORIGIN__') && !html.includes('__BLOCK_COUNT__'), `${file}: unreplaced template token`)
  assert.ok(!html.includes('<title>Tacto — Open-source React blocks for coding agents</title>') || file === 'index.html', `${file}: leaked homepage title`)
  return html
}

let count = 0
for (const page of pages) {
  checkFile(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, page)
  count++
}
for (const alias of routeAliases) {
  const meta = pages.find((page) => page.path === alias.target) ?? pages[0]
  checkFile(`${alias.path.slice(1)}.html`, meta, { pathname: alias.target })
  count++
}
for (const item of catalog.items) {
  const meta = blockRouteMeta({ slug: item.slug, name: item.name, desc: item.description })
  checkFile(`b/${item.slug}.html`, meta)
  count++
}
const home = checkFile('index.html', pages[0])
assert.ok(home.includes(`"description": "${catalog.items.length} open-source React blocks`), 'index.html JSON-LD block count is stale')
checkFile('404.html', { ...notFoundMeta, pathname: '/404' }, { canonical: false, robots: 'noindex,follow', pathname: '/404' })
assert.ok(existsSync(join(dist, 'assets')), 'dist/assets is missing')
console.log(`built html: ${count} route pages + 404.html verified`)
