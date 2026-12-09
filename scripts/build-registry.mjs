// Generates a shadcn-compatible registry in public/r from the real block sources.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { posix } from 'node:path'
import { DNA_PRESETS, LAYOUT_RECIPES, toDtcgJson } from '../src/lib/dna.ts'

const out = 'public/r'
mkdirSync(out, { recursive: true })
const read = (p) => readFileSync(p, 'utf8')
const file = (path, content = read(path), target = path) => ({ path, type: 'registry:file', target, content })
const tacto = (path) => posix.join('components/tacto', path)
const deployment = (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) || process.env.VERCEL_URL
const base = (process.env.TACTO_URL ?? (deployment ? `https://${deployment}` : '')).replace(/\/$/, '')
const publicSite = base || 'https://bali-six-ebon.vercel.app'
const write = (name, item) => writeFileSync(`${out}/${name}.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...item }, null, 2))

const importNames = (code) => [...code.matchAll(/^import\s+(?:["']([^"']+)["']|[\s\S]*?\sfrom\s+["']([^"']+)["'])/gm)].map((m) => m[1] ?? m[2])
const packageName = (name) => name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]
const dependenciesOf = (sources) => [...new Set(sources.flatMap(importNames).filter((name) => !name.startsWith('.') && name !== 'react').map(packageName))].sort()

const STR = `(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`
const unquote = (a, b) => (a ?? b ?? '').replace(/\\(['"\\])/g, '$1')

// Extracts string-tuple rows from a TS array literal without executing JSX/Vite globs.
function parseTupleRows(src) {
  const start = src.indexOf('const rows')
  if (start < 0) return []
  const body = src.slice(src.indexOf('= [', start) + 3)
  const rows = []
  for (const line of body.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('[')) continue
    if (trimmed === ']') break
    const cells = [...trimmed.matchAll(new RegExp(STR, 'g'))].map((m) => unquote(m[1], m[2]))
    if (cells.length >= 6) rows.push(cells)
  }
  return rows
}

const coreFiles = [['src/lib/feel.tsx', 'lib/feel.tsx'], ['src/lib/sound.ts', 'lib/sound.ts'], ['src/lib/canvas.ts', 'lib/canvas.ts'], ['src/blocks/blocks.css', 'blocks.css']].map(([path, target]) => file(path, read(path), tacto(target)))
write('core', {
  name: 'core', type: 'registry:lib', title: 'Tacto: core',
  description: 'Global spring provider, base styles, and utilities shared by Tacto own blocks.',
  dependencies: dependenciesOf(coreFiles.map(({ content }) => content)),
  files: coreFiles,
})

const catalog = read('src/blocks/index.ts')
const index = catalog + '\n' + read('src/blocks/more.ts') + '\n' + read('src/blocks/more2.ts')
const items = []
const vendor = 'src/vendor/bencho'
const vendorRows = parseTupleRows(read('src/blocks/bencho.ts'))
const vendorSlugs = new Set(vendorRows.map(([slug]) => slug))
if (vendorSlugs.size !== readdirSync(vendor, { withFileTypes: true }).filter((e) => e.isDirectory()).length) {
  throw new Error('Registry does not contain every vendored Bencho block.')
}

for (const f of readdirSync('src/blocks').filter((f) => f.endsWith('.tsx'))) {
  const name = f.replace('.tsx', '')
  const m = index.match(new RegExp(`slug:\\s*${STR},\\s*(?:flagship:\\s*true,\\s*)?file:\\s*['"]${name}['"],\\s*name:\\s*${STR}[^\\n]*\\n\\s*desc:\\s*${STR}`))
  if (!m) throw new Error(`Block source src/blocks/${f} is missing a matching catalog entry.`)
  const slug = unquote(m[1], m[2])
  const title = unquote(m[3], m[4])
  const description = unquote(m[5], m[6])
  if (vendorSlugs.has(slug)) continue
  const next = index.indexOf('slug:', m.index + m[0].length)
  const chunk = index.slice(m.index, next === -1 ? undefined : next)
  const meta = (k) => {
    const hit = chunk.match(new RegExp(`\\b${k}:\\s*${STR}`))
    return hit ? unquote(hit[1], hit[2]) : ''
  }
  const controls = [...chunk.matchAll(new RegExp(`\\bc\\(${STR},\\s*${STR},\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+)(?:,\\s*${STR})?\\)`, 'g'))].map((cm) => {
    const key = unquote(cm[1], cm[2])
    const label = unquote(cm[3], cm[4])
    const unit = unquote(cm[9], cm[10])
    return { key, label, min: +cm[5], max: +cm[6], step: +cm[7], value: +cm[8], ...(unit ? { unit } : {}) }
  })
  const sounds = [...(chunk.match(/sounds:\s*\[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((s) => s[1])
  const flagship = /flagship:\s*true/.test(m[0])
  const dependencies = dependenciesOf([read(`src/blocks/${f}`), ...coreFiles.map(({ content }) => content)])
  const info = { category: meta('category'), tier: meta('tier'), motion: meta('motion'), a11y: meta('a11y'), ai: meta('ai'), use: meta('use'), avoid: meta('avoid') }
  const own = file(`src/blocks/${f}`, read(`src/blocks/${f}`).replaceAll("'../lib/", "'./lib/"), tacto(f))
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies: dependenciesOf([own.content, ...coreFiles.map(({ content }) => content)]), files: [own, ...coreFiles] })
  items.push({ name: slug, type: 'registry:block', title, description, ...info, flagship, controls, sounds, dependencies, code: own.content })
}

const license = file('public/licencias.txt', read('public/licencias.txt'), tacto('LICENSES.txt'))
const targetOf = (path, root) => tacto(posix.relative(root, path).replace('bencho-tokens.css', 'tokens.css'))
const retarget = (code) => code.replaceAll('bencho-tokens.css', 'tokens.css')

for (const [slug, component, exportName, title, category, description] of vendorRows) {
  const path = `${vendor}/${slug}/${component}.tsx`
  const code = read(path)
  const imports = importNames(code)
  const dependencies = dependenciesOf([code])
  const styles = imports.filter((name) => name.startsWith('.') && name.endsWith('.css')).map((name) => {
    const target = posix.join(posix.dirname(path), name)
    return file(target, retarget(read(target)), targetOf(target, vendor))
  })
  const packagedCode = code.replace(/(["'])(\/(?:blocks|crowd|lab)\/[^"']+\.jpg)\1/g, (_, quote, asset) =>
    `${quote}data:image/jpeg;base64,${readFileSync(`public${asset}`).toString('base64')}${quote}`)
  const meta = { license: 'MIT', author: 'Tacto' }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies, files: [file(path, retarget(packagedCode), targetOf(path, vendor)), ...styles, license], meta })
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'free', flagship: false, code, path, exportName, dependencies, meta })
}

const curatedRows = parseTupleRows(read('src/blocks/curated.ts'))
if (curatedRows.length !== readdirSync('src/blocks/curated', { withFileTypes: true }).filter((e) => e.isDirectory()).length) {
  throw new Error('Registry does not contain every curated block directory.')
}
for (const [slug, component, title, category, description, motion, a11y, use, avoid] of curatedRows) {
  const dir = `src/blocks/curated/${slug}`
  const path = `${dir}/${component}.tsx`
  const code = read(path)
  const packagedCode = code.replace(/(["'])(\/(?:blocks|crowd|lab)\/[^"']+\.jpg)\1/g, (_, quote, asset) => `${quote}data:image/jpeg;base64,${readFileSync(`public${asset}`).toString('base64')}${quote}`)
  const dependencies = dependenciesOf([code])
  const styles = importNames(code).filter((name) => name.startsWith('.') && name.endsWith('.css')).map((name) => file(posix.join(dir, name), read(posix.join(dir, name)), targetOf(posix.join(dir, name), 'src/blocks/curated')))
  const meta = { license: 'MIT', author: 'Tacto' }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies, files: [file(path, packagedCode, targetOf(path, 'src/blocks/curated')), ...styles, license], meta })
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'free', flagship: false, exportName: component, motion, a11y, use, avoid, ai: `Copy it as-is: it is self-contained, inherits the active spring inside FeelProvider, and reads colors from CSS theme variables. Besides React, ${dependencies.length ? `it uses ${dependencies.join(' and ')}` : 'it needs no extra dependencies'}.`, code, path, dependencies, meta })
}

writeFileSync(`${out}/registry.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'tacto', homepage: base || 'https://github.com/sfaaf131/bali', items: items.map(({ name, type, title, description, meta }) => ({ name, type, title, description, meta })) }, null, 2))

writeFileSync(`${out}/catalog.json`, JSON.stringify({
  name: 'tacto', version: '2.0.0', homepage: publicSite, total: items.length,
  items: items.map((i) => ({
    slug: i.name, name: i.title, description: i.description, category: i.category,
    origin: 'Tacto', license: 'MIT', flagship: i.flagship,
    registryUrl: `${publicSite}/r/${i.name}.json`, pageUrl: `${publicSite}/b/${i.name}`, dependencies: i.dependencies,
    ...(i.controls ? { controls: i.controls, sounds: i.sounds } : {}),
    ...Object.fromEntries(['use', 'avoid', 'motion', 'a11y', 'ai'].filter((k) => i[k]).map((k) => [k, i[k]])),
  })),
}, null, 2))

writeFileSync(`${out}/dna.json`, JSON.stringify(toDtcgJson(DNA_PRESETS.tacto), null, 2))
writeFileSync(`${out}/dna-presets.json`, JSON.stringify(DNA_PRESETS, null, 2))
const runtime = (source, target, rewrites = []) => {
  let code = stripTypeScriptTypes(read(source), { mode: 'strip' })
  for (const [from, to] of rewrites) code = code.replaceAll(from, to)
  writeFileSync(target, `// Generated by scripts/build-registry.mjs from ${source}. Do not edit directly.\n${code}`)
}
runtime('src/lib/dna.ts', 'scripts/dna-runtime.mjs')
runtime('src/platform/ai-engine.ts', 'scripts/ai-engine-runtime.mjs')
runtime('src/platform/billing.ts', 'scripts/billing-runtime.mjs', [["'./ai-engine.ts'", "'./ai-engine-runtime.mjs'"]])
runtime('src/platform/compiler.ts', 'scripts/compiler-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
runtime('src/platform/upgrade.ts', 'scripts/upgrade-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
writeFileSync(`${out}/recipes.json`, JSON.stringify({ name: 'tacto-layout-recipes', version: '2.0.0', total: LAYOUT_RECIPES.length, recipes: LAYOUT_RECIPES }, null, 2))

const head = `# Tacto

> Open-source library of interactive React blocks under the MIT license. Third-party license notices live at /licencias.txt.

## Installation
- Via registry: \`npx shadcn@latest add ${publicSite}/r/<block>.json\`. Every bundle includes its shared files and npm dependencies.
- Own blocks: import \`components/tacto/blocks.css\` and wrap your app once in \`<FeelProvider>\` from \`components/tacto/lib/feel.tsx\`. Styles use Tacto CSS variables and \`tb-\` class prefixes.
- Self-contained blocks: installed under \`components/tacto/<block>/\` with dependencies, styles, the MIT notice (\`components/tacto/LICENSES.txt\`), and demo assets. Use \`class="dark"\` or \`data-theme="dark"\` for dark mode.

## Rules for coding agents (own blocks)
- Read the spring from \`useFeel().spring\`; do not define incompatible custom springs.
- Sounds via \`play(name)\` are optional and muted by default until enabled by the user; at most one per direct interaction, and \`success\`/\`error\` only for outcomes.
- Keep \`tb-\` class names and theme CSS variables instead of hardcoded colors.
- Read "When not to use" before picking a block.
`

const cats = [...new Set(items.map((i) => i.category))]
writeFileSync('public/llms.txt', `${head}
## Blocks
${cats.map((c) => `### ${c}\n${items.filter((i) => i.category === c).map((i) => `- [${i.title}](${publicSite}/b/${i.name}) (MIT): ${i.description}`).join('\n')}`).join('\n\n')}

## More
- [Full reference of all blocks with source code](${publicSite}/llms-full.txt)
- [Registry index](${publicSite}/r/registry.json)
- [Structured catalog manifest](${publicSite}/r/catalog.json)
- [Design identity in W3C DTCG 2025.10](${publicSite}/r/dna.json)
- [Layout recipes](${publicSite}/r/recipes.json)
- [Third-party licenses & attributions (MIT, CC0, Unsplash, OFL)](${publicSite}/licencias.txt)
- Read-only MCP server: \`node scripts/mcp-server.mjs\` (stdio) or \`POST ${publicSite}/api/mcp\` (Streamable HTTP).
- Deterministic visual auditor: \`npm run vision -- --url <url>\`.
- Installable editor skill: in progress.
`)

writeFileSync('public/llms-full.txt', `${head}
${items.map((i) => `## ${i.title} (${i.name})
Category: ${i.category} · License: MIT
${i.description}
${i.meta ? `- License: [MIT](${publicSite}/licencias.txt)
- Registry bundle with styles & assets: [${i.name}.json](${publicSite}/r/${i.name}.json)
- Usage: \`import { ${i.exportName} } from '@/components/tacto/${i.name}/${i.path.split('/').pop().replace(/\.tsx$/, '')}'\`
- Dependencies besides React: ${i.dependencies.join(', ') || 'none'}` : `- When to use: ${i.use}
- When not to use: ${i.avoid}
- Motion: ${i.motion}
- Accessibility: ${i.a11y}
- Notes for agents: ${i.ai}`}

\`\`\`tsx
${i.code.trim()}
\`\`\`
`).join('\n')}`)

const routes = ['/', '/blocks', '/docs', '/changelog', '/llms.txt', ...items.map((item) => `/b/${item.name}`)]
writeFileSync('public/robots.txt', `User-agent: *
Allow: /

Sitemap: ${publicSite}/sitemap.xml
`)
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${publicSite}${route}</loc></url>`).join('\n')}
</urlset>
`)
console.log(`registry: ${items.length} blocks + core`)
