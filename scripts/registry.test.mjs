import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'
import { test } from 'node:test'
import { parseSync, Visitor } from 'vite'
import { ownDefs } from '../src/blocks/own-data.ts'
import { SERVER_INFO, handleMcpMessage } from './mcp-core.mjs'
import { pruneStaleBundles, scanRegistryItem } from './registry-security.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const registry = (name) => JSON.parse(read(`public/r/${name}.json`))
const { items } = registry('registry')
const lock = JSON.parse(read('package-lock.json'))
const spec = (name) => `${name}@${lock.packages[`node_modules/${name}`].version}`

test('registry and agent indexes publish the same catalog without retired or duplicate slugs', () => {
  const slugs = items.map(({ name }) => name)
  const ownCount = readdirSync('src/blocks').filter((f) => f.endsWith('.tsx')).length
  const vendorCount = readdirSync('src/vendor/bencho', { withFileTypes: true }).filter((e) => e.isDirectory()).length
  const curatedCount = readdirSync('src/blocks/curated', { withFileTypes: true }).filter((e) => e.isDirectory()).length
  assert.equal(slugs.length, ownCount + vendorCount + curatedCount, 'every source block must map 1:1 to the registry')
  assert.equal(slugs.length, 111)
  assert.equal(new Set(slugs).size, slugs.length)
  for (const slug of ['burst-like', 'otp-field', 'compare-slider', 'tilt-card', 'card-stack', 'number-stepper', 'rank-bars', 'gauge', 'heatmap', 'donut-chart', 'dot-field', 'grid-beams', 'word-rotate', 'split-reveal', 'spotlight-cards', 'section-hero', 'section-cta', 'section-features', 'glow-card', 'rating', 'count-ticker', 'skeleton', 'stepper', 'flow-lines', 'aurora', 'section-footer', 'dynamic-island', 'animated-beam', 'orbiting-circles']) {
    assert.ok(!slugs.includes(slug))
  }
  const indexed = [...read('public/llms.txt').matchAll(/\]\((?:https?:\/\/[^/]+)?\/b\/([\w-]+)\)/g)].map((match) => match[1])
  const full = [...read('public/llms-full.txt').matchAll(/^## .+ \(([\w-]+)\)$/gm)].map((match) => match[1])
  assert.deepEqual(indexed.sort(), slugs.toSorted())
  assert.deepEqual(full.sort(), slugs.toSorted())
})

test('Bencho bundles ship the correct component, CSS imports, packages, and MIT notice', () => {
  const vendored = new Set(readdirSync('src/vendor/bencho', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name))
  const bencho = items.filter(({ name }) => vendored.has(name))
  assert.equal(bencho.length, 43)
  for (const slug of ['context-meter', 'dock', 'slide-confirm', 'toast-stack', 'checklist']) {
    assert.ok(bencho.some(({ name }) => name === slug))
  }
  for (const { name } of bencho) {
    const item = registry(name)
    const files = new Map(item.files.map(({ target, content }) => [target, content]))
    const [component] = files.keys()
    assert.ok(component.startsWith(`components/tacto/${name}/`), component)
    assert.equal(files.get('components/tacto/LICENSES.txt'), read('public/licenses.txt'))
    assert.equal(files.get('components/tacto/tokens.css'), read('src/vendor/bencho/bencho-tokens.css').replaceAll('bencho-tokens.css', 'tokens.css'))
    assert.ok(![...files.keys()].some((t) => /vendor|bencho/i.test(t)), name)
    const code = files.get(component)
    assert.doesNotMatch(code, /["']\/(blocks|crowd|lab)\/[^"']+\.jpg/)
    for (const [, css] of code.matchAll(/^import "(\.{1,2}\/[^"]+\.css)"/gm)) {
      assert.ok(files.has(posix.join(posix.dirname(component), css)))
    }
    const packageNames = [
      ...[...code.matchAll(/\bfrom "([^".][^"]+)"/g)].map(([, name]) => name),
      ...[...code.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)].map(([, name]) => name),
    ].filter((name) => name !== 'react')
    assert.deepEqual(item.dependencies, [...new Set(packageNames)].sort().map(spec))
  }
  assert.deepEqual(registry('folding-bill').devDependencies, [spec('@types/three')])
  assert.ok(registry('folding-bill').dependencies.includes(spec('three')))
  assert.ok(!registry('prompt-box').dependencies.some((d) => d.startsWith('react-dom@')), 'react-dom is a consumer peer, not a registry dependency')
  assert.ok(!registry('prompt-box').devDependencies?.some((d) => d.startsWith('@types/react-dom@')), 'React type packages belong to the consumer scaffold')
  assert.match(registry('image-compare').files[0].content, /data:image\/jpeg;base64,/)
})

test('every installable bundle ships the complete license text', () => {
  const files = readdirSync('public/r').filter((f) => f.endsWith('.json') && !['catalog.json', 'registry.json', 'dna.json', 'dna-presets.json', 'recipes.json'].includes(f))
  assert.equal(files.length, 112)
  for (const file of files) {
    const bundle = JSON.parse(read(`public/r/${file}`))
    const license = bundle.files.find((f) => f.target === 'components/tacto/LICENSES.txt')
    assert.ok(license, `${file} must install components/tacto/LICENSES.txt`)
    assert.match(license.content, /Copyright \(c\) 2026 Agustin Saez C\. and contributors/, file)
    assert.match(license.content, /Copyright \(c\) 2026 Lorenzo Cabra/, file)
  }
})

test('curated MIT blocks ship self-contained with a unified target and the license', () => {
  const slugs = ['unlock-face-id', 'wallet-card', 'holographic-foil', 'siri-orb', 'figma-comment', 'price-flow', 'toolbar-dynamic', 'expandable-cards', 'lens-zoom', 'power-off-slide', 'scratch-to-reveal', 'border-beam', 'apple-invites', 'text-morph']
  assert.equal(slugs.length, 14)
  for (const slug of slugs) {
    const item = registry(slug)
    const targets = item.files.map(({ target }) => target)
    assert.ok(targets[0].startsWith(`components/tacto/${slug}/`), slug)
    assert.ok(targets.includes('components/tacto/tacto-tokens.css'), slug)
    assert.ok(targets.includes('components/tacto/LICENSES.txt'), slug)
    assert.ok(item.files.some(({ target }) => target.endsWith('.css')), slug)
    assert.doesNotMatch(item.files[0].content, /(?:src|href)=["']https?:/)
    assert.match(item.files[0].content, /\(MIT\)/)
  }
  assert.match(read('public/licenses.txt'), /Eduardo Calvo/)
  assert.match(read('public/licenses.txt'), /Toolbar Dynamic, Text Morph, and Border Beam:[\s\S]*Copyright \(c\) 2024 ibelick/)
})

test('every CSS custom property referenced in own and curated bundles is defined in the same bundle', () => {
  const vendored = new Set(readdirSync('src/vendor/bencho', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name))
  for (const { name } of items.filter(({ name }) => !vendored.has(name))) {
    const item = registry(name)
    const css = item.files.filter(({ target }) => target.endsWith('.css')).map(({ content }) => content).join('\n')
    const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]))
    for (const m of css.matchAll(/var\((--[a-z0-9-]+)(?:\s*,|\))/gi)) {
      if (m[0].includes(',')) continue
      assert.ok(defined.has(m[1]), `${name}: undefined CSS variable ${m[1]}`)
    }
  }
})

test('build-registry ignores ephemeral Vercel preview URLs', () => {
  const src = read('scripts/build-registry.mjs')
  assert.match(src, /import \{[^}]*resolveSiteOrigin[^}]*\} from '\.\.\/src\/lib\/dna\.ts'/)
  assert.match(src, /resolveSiteOrigin\(process\.env\)/)
  const dna = read('src/lib/dna.ts')
  assert.match(dna, /VERCEL_ENV === 'production' \?/)
  assert.match(dna, /VERCEL_PROJECT_PRODUCTION_URL \|\| env\.VERCEL_URL/)
})

test('own blocks include the core and do not depend on localhost or another origin', () => {
  const { files: core } = registry('core')
  for (const { name } of items.filter(({ meta }) => meta?.author === 'Tacto')) {
    const item = registry(name)
    assert.equal(item.registryDependencies, undefined)
    assert.deepEqual(item.files.slice(1), core)
    const packageName = (dep) => dep.startsWith('@') ? dep.split('/').slice(0, 2).join('/') : dep.split('/')[0]
    const packageNames = [...item.files.filter(({ target }) => /\.tsx?$/.test(target)).map(({ content }) => content).join('\n').matchAll(/\bfrom ['"]([^'".][^'"]+)['"]/g)].map(([, dep]) => packageName(dep)).filter((dep) => dep !== 'react' && dep !== 'react-dom')
    const expected = [...new Set(['motion', ...packageNames])].sort()
    assert.deepEqual(item.dependencies, expected.map(spec), `${name} dependencies`)
  }
})

test('third-party MIT bundles credit their original authors and every catalog item exposes an author', () => {
  const vendored = new Set(readdirSync('src/vendor/bencho', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name))
  const catalog = JSON.parse(read('public/r/catalog.json'))
  assert.equal(catalog.items.length, 111)
  for (const item of catalog.items) assert.ok(typeof item.author === 'string' && item.author.length > 0, `${item.slug} catalog author`)
  for (const { name, meta } of items) {
    const bundle = registry(name)
    if (vendored.has(name)) {
      assert.equal(meta.author, 'Lorenzo Cabra', name)
      assert.equal(bundle.meta.author, 'Lorenzo Cabra', name)
      assert.equal(bundle.meta.notice, 'components/tacto/LICENSES.txt', name)
    } else if (meta.author !== 'Tacto') {
      assert.match(meta.author, /\(adapted by Tacto\)$/, name)
      assert.ok(!meta.author.startsWith('Tacto'), name)
      assert.equal(bundle.meta.author, meta.author, name)
      assert.equal(bundle.meta.notice, 'components/tacto/LICENSES.txt', name)
    } else {
      assert.equal(bundle.meta.author, 'Tacto', name)
    }
  }
})

test('every registry item is valid, self-contained and free of local URLs', () => {
  const names = ['core', ...items.map(({ name }) => name)]
  assert.equal(names.length, 112)
  for (const name of names) {
    const item = registry(name)
    assert.equal(item.$schema, 'https://ui.shadcn.com/schema/registry-item.json', name)
    assert.ok(item.files.length > 0, `${name} files`)
    for (const { path, content } of item.files) {
      assert.ok(typeof content === 'string' && content.length > 0, `${name} ${path} content`)
      assert.doesNotMatch(content, /http:\/\/(localhost|127\.0\.0\.1)/, `${name} ${path}`)
    }
  }
})

test('robots.txt and sitemap.xml cover every public route', () => {
  assert.match(read('public/robots.txt'), /^Sitemap: .+\/sitemap\.xml$/m)
  const xml = read('public/sitemap.xml')
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">[\s\S]*<\/urlset>\s*$/)
  const urls = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><\/url>/g)].map(([, loc]) => new URL(loc).pathname)
  assert.equal(xml.split('<url>').length - 1, urls.length)
  for (const route of ['/', '/blocks', '/docs', '/changelog', '/cloud', '/llms.txt']) assert.ok(urls.includes(route), route)
  const blockRoutes = urls.filter((route) => route.startsWith('/b/')).map((route) => route.slice(3))
  assert.deepEqual(blockRoutes.toSorted(), items.map(({ name }) => name).toSorted())
  assert.equal(new Set(urls).size, urls.length)
})

test('vercel.json serves prerendered route shells with clean URLs and keeps security headers aligned', () => {
  const config = JSON.parse(read('vercel.json'))
  assert.equal(config.cleanUrls, true, 'clean URLs map /docs and /b/<slug> to their prerendered HTML files')
  assert.equal(config.rewrites, undefined, 'no catch-all SPA rewrite: unknown paths must reach 404.html with status 404')
  assert.ok(read('package.json').includes('scripts/build-route-html.mjs'), 'build emits per-route HTML shells and 404.html')
  assert.ok(read('scripts/build-route-html.mjs').includes('404.html'))
  for (const path of ['scripts/build-route-html.mjs', 'src/lib/routes.ts']) assert.ok(existsSync(path), `missing ${path}`)
  assert.ok(config.headers.some((h) => h.source === '/manifest.webmanifest'))
  assert.equal(config.headers.find((h) => h.source === '/manifest.webmanifest').headers.find((h) => h.key === 'Content-Type').value, 'application/manifest+json; charset=utf-8')
  assert.ok(read('public/theme-init.js').includes('tacto-theme'))
  assert.ok(config.headers.some((h) => h.source === '/theme-init.js'))
  assert.ok(config.functions['api/mcp.mjs'].includeFiles.includes('public/r/**'))
  for (const fn of ['api/mcp.mjs', 'api/engine.mjs', 'api/cloud.mjs']) assert.ok(config.functions[fn].includeFiles.includes('scripts/*-runtime.mjs'), fn)
  for (const fn of ['api/engine.mjs', 'api/cloud.mjs']) {
    assert.ok(config.functions[fn].includeFiles.includes('public/r/catalog.json'), fn)
    assert.ok(!config.functions[fn].includeFiles.includes('public/r/**'), `${fn} must not bundle every registry file`)
  }
  for (const path of ['favicon.ico', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
    assert.ok(existsSync(`public/${path}`), `missing public/${path}`)
  }
  assert.ok(config.headers.some((h) => h.source.includes('favicon')), 'icon cache headers')
  const headers = (source) => Object.fromEntries(config.headers.find((h) => h.source === source).headers.map(({ key, value }) => [key, value]))
  const global = headers('/(.*)')
  for (const key of ['Content-Security-Policy', 'Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Cross-Origin-Opener-Policy']) {
    assert.ok(global[key], key)
  }
  for (const source of ['/r/(.*)', '/llms.txt', '/llms-full.txt', '/skill.md', '/.well-known/mcp/server-card.json']) assert.equal(headers(source)['Access-Control-Allow-Origin'], '*', source)
  for (const part of ["style-src-elem 'self' 'unsafe-inline'", "worker-src 'none'", "object-src 'none'", "frame-ancestors 'none'", "script-src 'self';", 'upgrade-insecure-requests']) assert.ok(global['Content-Security-Policy'].includes(part), part)
  assert.ok(!/script-src[^;]*unsafe/.test(global['Content-Security-Policy']))
  for (const key of ['Cross-Origin-Resource-Policy', 'X-Permitted-Cross-Domain-Policies', 'Origin-Agent-Cluster']) assert.ok(global[key], key)
  assert.equal(global['Cross-Origin-Resource-Policy'], 'same-origin')
  for (const source of ['/og.png', '/r/(.*)', '/llms.txt', '/llms-full.txt', '/skill.md', '/.well-known/mcp/server-card.json', '/api/(.*)']) assert.equal(headers(source)['Cross-Origin-Resource-Policy'], 'cross-origin', source)
  assert.match(global['Permissions-Policy'], /browsing-topics=\(\)/)
})

test('route HTML metadata replacement is strict, escapes text and keeps template literals intact', async () => {
  const { applyRouteMeta } = await import('./route-html.mjs')
  const template = '<html><head><title>Home — Tacto</title><meta name="description" content="Home" /><meta name="robots" content="index,follow" /><link rel="canonical" href="https://bali-six-ebon.vercel.app/" /><meta property="og:url" content="https://bali-six-ebon.vercel.app/" /><meta property="og:title" content="Home" /><meta property="og:description" content="Home" /><meta name="twitter:title" content="Home" /><meta name="twitter:description" content="Home" /></head></html>'
  const meta = { title: 'Keep $& <tag> & "quotes"', description: 'Costs $1 and $` plus <script> & "quotes"', path: '/b/demo', robots: 'index,follow' }
  const html = applyRouteMeta(template, 'https://bali-six-ebon.vercel.app/', meta)
  assert.ok(html.includes('<title>Keep $&amp; &lt;tag&gt; &amp; &quot;quotes&quot;</title>'))
  assert.ok(html.includes('content="Costs $1 and $` plus &lt;script&gt; &amp; &quot;quotes&quot;"'), 'replacement patterns such as $& must stay literal')
  assert.ok(html.includes('rel="canonical" href="https://bali-six-ebon.vercel.app/b/demo"'))
  assert.ok(html.includes('property="og:url" content="https://bali-six-ebon.vercel.app/b/demo"'))
  assert.ok(html.includes('property="og:description" content="Costs $1 and $` plus &lt;script&gt; &amp; &quot;quotes&quot;"'))
  const alias = applyRouteMeta(template, 'https://example.test', { ...meta, title: 'Docs', description: 'Docs description', path: '/docs', pathname: '/docs' })
  assert.ok(alias.includes('rel="canonical" href="https://example.test/docs"'))
  const notFound = applyRouteMeta(template, 'https://bali-six-ebon.vercel.app', { title: 'Page not found — Tacto', description: 'Missing', path: '/404', robots: 'noindex,follow', canonical: false })
  assert.ok(!notFound.includes('rel="canonical"'))
  assert.ok(notFound.includes('name="robots" content="noindex,follow"'))
  assert.throws(() => applyRouteMeta('<html><head></head></html>', 'https://example.test', meta), /missing title marker/)
  assert.throws(() => applyRouteMeta(template.replace('<link rel="canonical" href="https://bali-six-ebon.vercel.app/" />', ''), 'https://example.test', { ...meta, canonical: false }), /missing canonical marker/)
  const buildScript = read('scripts/build-route-html.mjs')
  assert.match(buildScript, /page\.path === '\/' \? 'index\.html'/, 'home page metadata is regenerated from staticPageMeta too')
  assert.match(buildScript, /for \(const alias of routeAliases\)/, 'aliases are generated from the shared routeAliases list')
  assert.match(read('index.html'), /__BLOCK_COUNT__/, 'index.html derives counts from the catalog at build time')
})

test('index.html pins theme-init.js with Subresource Integrity', () => {
  const hash = createHash('sha384').update(readFileSync(new URL('../public/theme-init.js', import.meta.url))).digest('base64')
  assert.ok(read('index.html').includes(`<script src="/theme-init.js" integrity="sha384-${hash}" crossorigin="anonymous"></script>`))
})

test('MIT and font licenses ship with the site', () => {
  assert.match(read('LICENSE'), /MIT License/)
  assert.ok(!JSON.parse(read('package.json')).dependencies?.['@fontsource/inter'], '@fontsource/inter sigue en package.json')
  assert.throws(() => read('public/licenses/inter-OFL.txt'))
  assert.ok(read('public/licenses.txt').length > 0)
  assert.equal(read('public/licencias.txt'), read('public/licenses.txt'), 'legacy /licencias.txt alias stays byte-identical')
  for (const file of ['geist-OFL.txt', 'geist-mono-OFL.txt', 'bricolage-grotesque-OFL.txt']) {
    assert.ok(read(`public/licenses/${file}`).length > 0, file)
  }
})



test('own block button types match form ownership', () => {
  const issues = []
  let auxiliary = 0, submit = 0
  const prop = (node, key) => node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === key)?.value?.value
  for (const { file, slug } of ownDefs) {
    const filename = `src/blocks/${file}.tsx`
    const code = read(filename).replaceAll('\r\n', '\n')
    const installed = registry(slug).files.find((f) => f.target === `components/tacto/${file}.tsx`)
    assert.equal(installed?.content, code.replaceAll("'../lib/", "'./lib/"), slug)
    const { program, errors } = parseSync(filename, code, { lang: 'tsx' })
    assert.deepEqual(errors, [], filename)
    const forms = []
    new Visitor({
      JSXElement({ openingElement: node }) {
        if (node.name.name === 'form') forms.push(prop(node, 'className'))
      },
      'JSXElement:exit'({ openingElement: node }) {
        if (node.name.name === 'form') forms.pop()
      },
      JSXOpeningElement(node) {
        const { name, attributes } = node
        const tag = name.type === 'JSXMemberExpression' ? `${name.object.name}.${name.property.name}` : name.name
        if (tag !== 'button' && tag !== 'motion.button') return
        const send = slug === 'chat-thread' && forms.at(-1) === 'tb-chat-form' && tag === 'motion.button' && prop(node, 'aria-label') === 'Send'
        const expected = send ? 'submit' : 'button'
        const types = attributes.filter((a) => a.type === 'JSXAttribute' && a.name.name === 'type')
        if (types.length !== 1 || types[0].value?.type !== 'Literal' || types[0].value.value !== expected || attributes.some((a) => a.type === 'JSXSpreadAttribute' && a.start > types[0].start)) {
          issues.push(`${slug} ${filename}:${node.start} expected type="${expected}"`)
        }
        if (send) submit++
        else auxiliary++
      },
    }).visit(program)
  }
  assert.equal(issues.length, 0, `${issues.length} invalid buttons in ${new Set(issues.map((s) => s.split(' ')[0])).size} files:\n${issues.join('\n')}`)
  assert.equal(submit, 1)
  assert.equal(auxiliary, 74)
})

test('catalog import metadata matches installed targets', () => {
  const { items } = registry('catalog')
  for (const { slug, file, dir, exportName, origin } of items) {
    const standalone = origin !== 'Tacto'
    assert.equal(dir, standalone ? slug : undefined, slug)
    if (standalone) assert.ok(exportName, slug)
    else assert.equal(exportName, undefined, slug)
    const target = `components/tacto/${standalone ? `${slug}/` : ''}${file}.tsx`
    const entries = registry(slug).files.filter((f) => f.target.endsWith('.tsx') && !f.target.includes('/lib/'))
    assert.deepEqual(entries.map((f) => f.target), [target], slug)
    const signature = standalone ? `export function ${exportName}(` : `export default function ${file}(`
    assert.ok(entries[0].content.includes(signature), slug)
  }
  assert.equal(items.filter((i) => !i.dir).length, 54)
  assert.equal(items.filter((i) => i.dir).length, 57)
  const swap = items.find((i) => i.slug === 'asset-swap')
  assert.deepEqual([swap.dir, swap.file, swap.exportName], ['asset-swap', 'Swap', 'Swap'])
})

test('catalog.json is a structured manifest of the whole registry', () => {
  const catalog = registry('catalog')
  assert.equal(catalog.name, 'tacto')
  assert.equal(catalog.total, 111)
  assert.equal(catalog.items.length, catalog.total)
  assert.deepEqual(catalog.items.map(({ slug }) => slug).toSorted(), items.map(({ name }) => name).toSorted())
  for (const slug of ['context-meter', 'huddle', 'stacked-bars', 'wake-slider']) assert.equal(catalog.items.find((i) => i.slug === slug)?.origin, 'Bencho', slug)
  assert.equal(catalog.items.find((i) => i.slug === 'wallet-card')?.origin, 'SmoothUI')
  assert.equal(catalog.items.find((i) => i.slug === 'text-morph')?.origin, 'Motion Primitives')
  assert.equal(catalog.items.find((i) => i.slug === 'lens-zoom')?.origin, 'Magic UI')
  assert.equal(catalog.items.find((i) => i.slug === 'border-beam')?.origin, 'Magic UI / Motion Primitives')
  for (const slug of ['slide-confirm', 'voice-note', 'folding-bill']) {
    const item = catalog.items.find((i) => i.slug === slug)
    assert.ok(item.use && item.avoid && item.motion && item.a11y, `${slug} usage constraints`)
  }
  for (const slug of ['prompt-box']) {
    const item = catalog.items.find((i) => i.slug === slug)
    assert.ok(item, slug)
    assert.equal(item.origin, 'Tacto')
    assert.ok(item.controls.length > 0 && item.sounds.length > 0 && item.use && item.avoid && item.motion && item.a11y && item.ai, slug)
  }
  for (const item of catalog.items) {
    assert.equal(item.license, 'MIT')
    assert.match(item.registryUrl, new RegExp(`/r/${item.slug}\\.json$`))
    assert.match(item.pageUrl, new RegExp(`/b/${item.slug}$`))
  }
  assert.match(read('public/llms.txt'), /\/r\/catalog\.json/)
})

test('dna.json is a W3C DTCG token file and recipes.json lists curated layouts', () => {
  const dna = registry('dna')
  assert.equal(dna.$schema, 'https://www.designtokens.org/tr/2025.10/format/')
  for (const mode of ['light', 'dark']) {
    for (const key of ['bg', 'surface', 'ink', 'muted', 'accent', 'accentText', 'ok', 'bad']) {
      assert.equal(dna.color[mode][key].$type, 'color')
      const { colorSpace, components, hex } = dna.color[mode][key].$value
      assert.equal(colorSpace, 'srgb')
      assert.equal(components.length, 3)
      assert.ok(components.every((c) => typeof c === 'number' && c >= 0 && c <= 1))
      assert.match(hex, /^#[0-9a-f]{6}$/)
    }
  }
  assert.ok(dna.fontFamily.display.$value.length > 0)
  assert.deepEqual(dna.dimension.radius.$value, { value: 16, unit: 'px' })
  assert.equal(dna.$extensions['dev.tacto'].id, 'tacto')
  const presets = registry('dna-presets')
  assert.deepEqual(Object.keys(presets), ['tacto', 'cobalto', 'bosque', 'chicle', 'lima'])
  for (const preset of Object.values(presets)) assert.match(preset.light.accent, /^#[0-9a-f]{6}$/)
  const { recipes, total } = registry('recipes')
  assert.equal(total, 5)
  assert.deepEqual(recipes.map(({ id }) => id), ['instrument-hero', 'workbench-split', 'specimen-catalog', 'agent-console', 'telemetry-dashboard'])
  const slugs = new Set(items.map(({ name }) => name))
  for (const recipe of recipes) {
    assert.ok(recipe.gridSpec && recipe.compositionRules.length && recipe.antiPatterns.length, recipe.id)
    for (const slug of recipe.recommendedBlocks) assert.ok(slugs.has(slug), `${recipe.id}: ${slug}`)
  }
  assert.match(read('public/llms.txt'), /\/r\/dna\.json/)
  assert.match(read('public/llms.txt'), /\/r\/recipes\.json/)
})

test('privacy and security hardening is in place', () => {
  const config = JSON.parse(read('vercel.json'))
  const global = Object.fromEntries(config.headers.find((h) => h.source === '/(.*)').headers.map(({ key, value }) => [key, value]))
  assert.equal(global['Referrer-Policy'], 'no-referrer')
  assert.equal(config.cleanUrls, true)
  assert.equal(config.rewrites, undefined)
  const txt = read('public/.well-known/security.txt')
  assert.match(txt, /^Contact: https:\/\//m)
  assert.match(txt, /^Expires: \d{4}-\d{2}-\d{2}T/m)
  const cacheOf = (source) => config.headers.find((h) => h.source === source)?.headers.find((h) => h.key === 'Cache-Control')?.value
  for (const source of ['/crowd/(.*)', '/lab/(.*)', '/blocks/(.*)']) assert.match(cacheOf(source), /max-age=604800, stale-while-revalidate=86400/, source)
  assert.match(cacheOf('/r/(.*)'), /stale-while-revalidate=600/)
  assert.match(cacheOf('/.well-known/security.txt'), /max-age=86400/)
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`])
  for (const file of walk('src').filter((f) => /\.(tsx?|css)$/.test(f))) assert.ok(!read(file).includes('@fontsource/inter'), file)
})

test('registry bundles pass the static security scan', () => {
  const skip = new Set(['catalog', 'registry', 'dna', 'dna-presets', 'recipes'])
  const names = readdirSync(new URL('../public/r/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((n) => !skip.has(n))
  assert.ok(names.length >= 112, 'every block bundle plus core')
  for (const name of names) {
    const item = registry(name)
    assert.ok(item.$schema && item.name === name && item.type && Array.isArray(item.files) && item.files.length > 0, name)
    assert.deepEqual(scanRegistryItem(item), [], `${name} failed the static security scan`)
  }
  // Negative controls: every forbidden sink and external URL form must be caught.
  const scanFixture = (content) => scanRegistryItem({ name: 'fixture', files: [{ path: 'src/blocks/Fixture.tsx', target: 'components/tacto/Fixture.tsx', content }] })
  for (const hostile of [
    'eval("1")',
    'new Function("return 1")()',
    'Function("return this")()',
    'el.innerHTML = value',
    'el.outerHTML = value',
    'el.insertAdjacentHTML("beforeend", value)',
    'document.write(value)',
    'setTimeout("alert(1)", 10)',
    'const u = "javascript:alert(1)"',
    'const u = "data:text/html,<script>"',
    'const u = "//evil.example/x.js"',
    'const u = "https://evil.example/x.js"',
    'const ws = new WebSocket("wss://evil.example/socket")',
    'const ws = new WebSocket("ws://evil.example/socket")',
    'const x = `${`/*`}` + eval("1") + `*/`',
    'const x = `${`/*`}` + fetch("https://evil.example/x") + `*/`',
    'const x = `${`//`}` + el.innerHTML = value + `\n`',
  ]) assert.ok(scanFixture(hostile).length > 0, `security scanner missed: ${hostile}`)
  assert.deepEqual(scanFixture('const ok = <img src="data:image/png;base64,AAAA" /> // https://bencho.dev notice'), [])
  assert.deepEqual(scanFixture('// eval( is documented as forbidden\nconst x = 1'), [], 'commented documentation must not fail the scan')
  assert.deepEqual(scanFixture('/* new Function( docs */ const x = 1'), [])
  assert.deepEqual(scanFixture('const re = /[/*]/g\nconst x = 1'), [], 'regex character classes with comment delimiters are not comments')
  assert.ok(scanFixture('const re = /[/*]/g\nel.innerHTML = value').length > 0, 'sinks after a class regex must still be caught')
  assert.ok(scanFixture('const re = /[/]/g\nconst u = "https://evil.example/x.js"').length > 0, 'URLs after a class regex must still be caught')
  assert.ok(scanFixture('const re = /\\/*/.test(u) ? eval("1") : null').length > 0, 'escaped slash regex must not hide a sink')
  const scanPath = (path, target = path) => scanRegistryItem({ name: 'fixture', files: [{ path, target, content: 'export default 1' }] })
  for (const badPath of ['../escape.tsx', '/abs.tsx', 'C:\\temp\\x.tsx', 'components\\tacto\\x.tsx', 'components/../x.tsx', '//server/share/x.tsx']) {
    assert.ok(scanPath(badPath).length > 0, `security scanner accepted path ${badPath}`)
  }
})

test('public onboarding matches the real MCP inventory and states access gates', async () => {
  const call = async (method) => {
    const reply = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method, params: {} }, { origin: 'https://bali-six-ebon.vercel.app' })
    assert.ok(reply?.result, `${method}: ${JSON.stringify(reply)}`)
    return reply.result
  }
  const [tools, resources, templates, prompts] = await Promise.all(['tools/list', 'resources/list', 'resources/templates/list', 'prompts/list'].map(call))
  assert.equal(tools.tools.length, 9)
  assert.equal(resources.resources.length, 9)
  assert.equal(templates.resourceTemplates.length, 2)
  assert.equal(prompts.prompts.length, 3)
  const card = JSON.parse(read('public/.well-known/mcp/server-card.json'))
  assert.equal(card.capabilities.tools, tools.tools.length)
  assert.equal(card.capabilities.resources, resources.resources.length)
  assert.equal(card.capabilities.resourceTemplates, templates.resourceTemplates.length)
  assert.equal(card.capabilities.prompts, prompts.prompts.length)
  for (const doc of ['public/llms.txt', 'public/skill.md', 'src/pages/Docs.tsx', 'src/pages/Home.tsx']) {
    assert.ok(!read(doc).includes('requires repository access'), `${doc}: stale private-repository caveat`)
  }
  const llms = read('public/llms.txt')
  assert.ok(llms.includes('](https://bali-six-ebon.vercel.app/skill.md)'), 'llms.txt must link the public skill guide')
  assert.ok(!llms.includes('`tacto://block/{slug}`'), 'llms.txt resource inventory drift')
  const docs = read('src/pages/Docs.tsx')
  const resourcesRow = docs.match(/const resources = \[([^\]]+)\]/)
  assert.ok(resourcesRow, 'docs resources row missing')
  assert.equal((resourcesRow[1].match(/tacto:\/\//g) ?? []).length, 9, 'docs must list exactly the nine literal resources')
  assert.ok(!resourcesRow[1].includes('{slug}'), 'docs resources must not mix templates into the literal resources')
  assert.equal((docs.match(/tacto:\/\/block\/\{slug\}/g) ?? []).length >= 1, true, 'docs must show the block template separately')
  assert.equal((docs.match(/tacto:\/\/dna\/\{skin\}/g) ?? []).length >= 1, true, 'docs must show the dna template separately')
})

test('agent skill, MCP server card, and CLI package metadata stay in sync', () => {
  const skill = read('skills/tacto/SKILL.md').replaceAll('\r\n', '\n')
  assert.match(skill, /^---\nname: tacto\ndescription: /m)
  assert.equal(read('public/skill.md').replaceAll('\r\n', '\n'), skill)
  const card = JSON.parse(read('public/.well-known/mcp/server-card.json'))
  assert.equal(card.name, 'io.github.sfaaf131/tacto')
  assert.ok(card.description.length > 0 && card.description.length <= 100, `server-card description exceeds 100 chars (${card.description.length})`)
  assert.equal(card.authentication.required, false)
  assert.equal(card.remotes[0].type, 'streamable-http')
  assert.match(card.remotes[0].url, /\/api\/mcp$/)
  assert.deepEqual(card.capabilities, { tools: 9, resources: 9, resourceTemplates: 2, prompts: 3, readOnly: true })
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.bin['tacto-ui'], 'bin/tacto.mjs')
  assert.equal(pkg.bin.tacto, 'bin/tacto.mjs')
  assert.equal(pkg.bin['tacto-mcp'], 'scripts/mcp-server.mjs')
  assert.equal(pkg.bin['tacto-vision'], 'scripts/tacto-vision.mjs')
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes('bin/tacto.mjs') && pkg.files.includes('skills/tacto/SKILL.md'))
  assert.ok(pkg.files.includes('scripts/tacto-vision.mjs'), 'Vision must ship in the package files')
  assert.equal(pkg.peerDependencies?.playwright !== undefined, true, 'playwright is declared as an optional peer')
  assert.equal(pkg.peerDependenciesMeta?.playwright?.optional, true)
  assert.equal(pkg.peerDependenciesMeta?.['@axe-core/playwright']?.optional, true)
  assert.doesNotMatch(read('scripts/tacto-vision.mjs'), /^import .* from ['"](?:playwright|@axe-core\/playwright)['"]/m, 'browser dependencies must load lazily')
  assert.equal(card.version, pkg.version, 'server card version matches package.json')
  assert.equal(registry('catalog').version, pkg.version, 'catalog version matches package.json')
  assert.equal(registry('recipes').version, pkg.version, 'recipes version matches package.json')
  assert.equal(registry('dna').$extensions['dev.tacto'].version, pkg.version, 'DNA extension version matches package.json')
  assert.equal(SERVER_INFO.version, pkg.version, 'MCP serverInfo version matches package.json')
  assert.equal(lock.version, pkg.version, 'lockfile version matches package.json')
  assert.equal(lock.packages['']?.version, pkg.version, 'lockfile root package version matches package.json')
  assert.match(read('src/pages/Changelog.tsx'), new RegExp(`v: '${pkg.version.replaceAll('.', '\\.')}'`), 'changelog page labels the current release')
  assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[${pkg.version.replaceAll('.', '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}`, 'm'), 'CHANGELOG.md has a dated section for the current release')
})

test('package files allowlist covers every shipped runtime import', () => {
  const pkg = JSON.parse(read('package.json'))
  const walkFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walkFiles(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`])
  const shipped = new Set(['package.json'])
  for (const entry of pkg.files) {
    if (entry.includes('*')) {
      const pattern = new RegExp(`^${entry.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+')}$`)
      for (const file of walkFiles(entry.split('/')[0])) if (pattern.test(file)) shipped.add(file)
    } else if (existsSync(entry) && statSync(entry).isDirectory()) {
      for (const file of walkFiles(entry)) shipped.add(file)
    } else if (existsSync(entry)) shipped.add(entry)
  }
  for (const target of Object.values(pkg.bin)) shipped.add(target)
  for (const file of [...shipped].filter((path) => /\.(?:mjs|js)$/.test(path))) {
    const code = read(file)
    const { program, errors } = parseSync(file, code, { lang: 'js' })
    assert.deepEqual(errors, [], `${file}: parse errors while checking the packaging closure`)
    const imports = []
    new Visitor({
      ImportDeclaration(node) { imports.push(node.source.value) },
      ExportAllDeclaration(node) { imports.push(node.source.value) },
      ExportNamedDeclaration(node) { if (node.source) imports.push(node.source.value) },
      ImportExpression(node) { if (typeof node.source?.value === 'string') imports.push(node.source.value) },
    }).visit(program)
    for (const specifier of imports) {
      assert.ok(specifier.startsWith('node:') || specifier.startsWith('.') || specifier.startsWith('@/'), `${file}: unexpected external runtime import "${specifier}"`)
      if (specifier.startsWith('.')) {
        const resolved = posix.normalize(posix.join(posix.dirname(file), specifier))
        assert.ok(shipped.has(resolved), `${file}: imports ${specifier}, which the package files allowlist omits`)
      }
    }
  }
})

test('registry pruning removes stale bundles and keeps expected files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tacto-prune-'))
  try {
    writeFileSync(join(dir, 'keep.json'), '{}')
    writeFileSync(join(dir, 'stale.json'), '{}')
    writeFileSync(join(dir, 'notes.txt'), 'keep me')
    const removed = pruneStaleBundles(dir, new Set(['keep']))
    assert.deepEqual(removed, ['stale.json'])
    assert.deepEqual(readdirSync(dir).sort(), ['keep.json', 'notes.txt'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('browser accessibility contracts stay wired', () => {
  const app = read('src/App.tsx')
  assert.match(app, /Suspense fallback=\{<div className="page-wait" role="status" aria-live="polite">/)
  assert.match(app, /<span className="sr-only">Loading page…<\/span>/)
  assert.doesNotMatch(read('src/pages/Catalog.tsx'), /<label className="field"><Search/)
  assert.match(read('src/pages/Catalog.tsx'), /<div className="field"><Search/)
  assert.match(read('src/pages/BlockPage.tsx'), /aria-controls=\{tab === t \? `bench-panel-\$\{t\}` : undefined\}/)
  assert.match(read('src/pages/BlockPage.tsx'), /role="region" aria-label="Block props"/)
  assert.match(read('src/pages/Docs.tsx'), /role="region" aria-label="Motion presets"/)
})
