// Generates static HTML shells with route-specific metadata for every public page, so social
// scrapers and non-JS crawlers see the right title, description, canonical and og:url, and so
// Vercel can serve a real 404.html for unknown paths.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockRouteMeta, notFoundMeta, routeAliases, staticPageMeta } from '../src/lib/routes.ts'
import { resolveSiteOrigin } from './dna-runtime.mjs'
import { applyRouteMeta } from './route-html.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const origin = resolveSiteOrigin(process.env).replace(/\/+$/, '')
const base = readFileSync(join(dist, 'index.html'), 'utf8')
const catalog = JSON.parse(readFileSync(join(root, 'public/r/catalog.json'), 'utf8'))

const withMeta = (html, meta) => applyRouteMeta(html, origin, meta)

function emit(file, html) {
  const target = join(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, html)
}

const pages = staticPageMeta(catalog.items.length)
let count = 0
for (const page of pages) {
  emit(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, withMeta(base, page))
  count++
}
for (const alias of routeAliases) {
  const meta = pages.find((page) => page.path === alias.target) ?? pages[0]
  emit(`${alias.path.slice(1)}.html`, withMeta(base, { ...meta, pathname: alias.target }))
  count++
}
for (const item of catalog.items) {
  const meta = blockRouteMeta({ slug: item.slug, name: item.name, desc: item.description })
  emit(`b/${item.slug}.html`, withMeta(base, meta))
  count++
}
emit('404.html', withMeta(base, { ...notFoundMeta, pathname: '/404', robots: 'noindex,follow', canonical: false }))
console.log(`route html: ${count} prerendered pages + 404.html`)
