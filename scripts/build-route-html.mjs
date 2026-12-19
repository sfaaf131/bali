// Generates static HTML shells with route-specific metadata for every public page, so social
// scrapers and non-JS crawlers see the right title, description, canonical and og:url, and so
// Vercel can serve a real 404.html for unknown paths.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockRouteMeta, notFoundMeta, routeAliases, staticPageMeta } from '../src/lib/routes.ts'
import { resolveSiteOrigin } from './dna-runtime.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const origin = resolveSiteOrigin(process.env).replace(/\/+$/, '')
const base = readFileSync(join(dist, 'index.html'), 'utf8')
const catalog = JSON.parse(readFileSync(join(root, 'public/r/catalog.json'), 'utf8'))
const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

function withMeta(html, { title, description, path, pathname = path, robots = 'index,follow', canonical = true }) {
  const url = `${origin}${pathname}`
  const safeTitle = escapeHtml(title)
  const safeDescription = escapeHtml(description)
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${safeDescription}" />`)
    .replace(/<meta name="robots" content="[^"]*"\s*\/>/, `<meta name="robots" content="${robots}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeHtml(url)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${safeDescription}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${safeDescription}" />`)
  if (canonical) out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeHtml(url)}" />`)
  else out = out.replace(/\s*<link rel="canonical" href="[^"]*"\s*\/>/, '')
  return out
}

function emit(file, html) {
  const target = join(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, html)
}

const pages = staticPageMeta(catalog.items.length)
let count = 0
for (const page of pages) {
  if (page.path === '/') continue
  emit(`${page.path.slice(1)}.html`, withMeta(base, page))
  count++
}
for (const [alias, target] of Object.entries(routeAliases)) {
  const meta = pages.find((page) => page.path === target) ?? pages[0]
  emit(`${alias.slice(1)}.html`, withMeta(base, { ...meta, pathname: target }))
  count++
}
for (const item of catalog.items) {
  const meta = blockRouteMeta({ slug: item.slug, name: item.name, desc: item.description })
  emit(`b/${item.slug}.html`, withMeta(base, meta))
  count++
}
emit('404.html', withMeta(base, { ...notFoundMeta, pathname: '/404', robots: 'noindex,follow', canonical: false }))
console.log(`route html: ${count} prerendered pages + 404.html`)
