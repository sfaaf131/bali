// Generates a shadcn-compatible registry in public/r from the real block sources.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { posix } from 'node:path'
import { DEFAULT_ORIGIN, DNA_PRESETS, LAYOUT_RECIPES, resolveSiteOrigin, toDtcgJson } from '../src/lib/dna.ts'
import { ownDefs } from '../src/blocks/own-data.ts'
import { showcase } from '../src/blocks/showcase-data.ts'
import { benchoDetails, benchoRows } from '../src/blocks/bencho-data.ts'
import { curatedRows } from '../src/blocks/curated-data.ts'
import { scanRegistryItem, pruneStaleBundles } from './registry-security.mjs'

const out = 'public/r'
mkdirSync(out, { recursive: true })
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const pkgVersion = JSON.parse(read('package.json')).version
const file = (path, content = read(path), target = path) => ({ path, type: 'registry:file', target, content })
const tacto = (path) => posix.join('components/tacto', path)
const publicSite = resolveSiteOrigin(process.env)
const base = publicSite === DEFAULT_ORIGIN ? '' : publicSite
const showcaseSet = new Set(showcase)
const write = (name, item) => {
  const payload = { $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...item }
  const violations = scanRegistryItem(payload)
  if (violations.length) throw new Error(`Registry security scan failed:\n${violations.join('\n')}`)
  writeFileSync(`${out}/${name}.json`, JSON.stringify(payload, null, 2))
}

const importNames = (code) => [
  ...[...code.matchAll(/^import\s+(?:["']([^"']+)["']|[\s\S]*?\sfrom\s+["']([^"']+)["'])/gm)].map((m) => m[1] ?? m[2]),
  ...[...code.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]),
  ...[...code.matchAll(/^export\s+(?:\*|\{[^}]*\})\s+from\s+["']([^"']+)["']/gm)].map((m) => m[1]),
]
const embedImages = (code, slug) => {
  const mime = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp', avif: 'avif', gif: 'gif' }
  const packed = code.replace(/(["'])(\/(?:blocks|crowd|lab)\/[^"']+\.(jpg|jpeg|png|webp|avif|gif))\1/g, (_, quote, asset, ext) =>
    `${quote}data:image/${mime[ext]};base64,${readFileSync(`public${asset}`).toString('base64')}${quote}`)
  const leftover = packed.match(/["'](\/[a-z0-9-]+\/[^"']+\.(jpg|jpeg|png|webp|avif|gif|svg))["']/i)
  if (leftover) throw new Error(`${slug}: image reference ${leftover[1]} would ship as a broken root-relative URL. Embed it or move the asset under /blocks, /crowd or /lab.`)
  return packed
}
const packageName = (name) => name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]
const lock = JSON.parse(read('package-lock.json'))
const dependencySpec = (name) => {
  const version = lock.packages?.[`node_modules/${name}`]?.version
  if (!version) throw new Error(`Cannot pin registry dependency ${name}: missing from package-lock.json`)
  return `${name}@${version}`
}
const importedPackages = (sources) => [...new Set(sources.flatMap(importNames).filter((name) => !name.startsWith('.') && name !== 'react' && name !== 'react-dom').map(packageName))].sort()
const dependenciesOf = (sources) => importedPackages(sources).map(dependencySpec)
const devDependenciesOf = (sources) => importedPackages(sources).flatMap((name) => {
  if (name.startsWith('@')) return []
  const types = `@types/${name}`
  if (!lock.packages?.[`node_modules/${types}`]?.version) return []
  try {
    const pkg = JSON.parse(read(`node_modules/${name}/package.json`))
    return pkg.types || pkg.typings ? [] : [dependencySpec(types)]
  } catch {
    return []
  }
})
const dependencyFields = (sources) => {
  const devDependencies = devDependenciesOf(sources)
  return devDependencies.length ? { devDependencies } : {}
}

const license = file('public/licenses.txt', read('public/licenses.txt'), tacto('LICENSES.txt'))
const tactoTokens = file('src/blocks/tacto-tokens.css', read('src/blocks/tacto-tokens.css'), tacto('tacto-tokens.css'))
const coreFiles = [
  license,
  file('src/lib/feel.tsx', read('src/lib/feel.tsx'), tacto('lib/feel.tsx')),
  file('src/lib/sound.ts', read('src/lib/sound.ts'), tacto('lib/sound.ts')),
  file('src/lib/canvas.ts', read('src/lib/canvas.ts'), tacto('lib/canvas.ts')),
  file('src/lib/roving.ts', read('src/lib/roving.ts'), tacto('lib/roving.ts')),
  tactoTokens,
  file('src/blocks/blocks.css', `@import './tacto-tokens.css';\n\n${read('src/blocks/blocks.css')}`, tacto('blocks.css')),
]
write('core', {
  name: 'core', type: 'registry:lib', title: 'Tacto: core',
  description: 'Global spring provider, base styles, and utilities shared by Tacto own blocks.',
  dependencies: dependenciesOf(coreFiles.map(({ content }) => content)),
  ...dependencyFields(coreFiles.map(({ content }) => content)),
  files: coreFiles,
})

const items = []
const vendor = 'src/vendor/bencho'
const vendorRows = benchoRows
const vendorSlugs = new Set(vendorRows.map(([slug]) => slug))
if (vendorSlugs.size !== readdirSync(vendor, { withFileTypes: true }).filter((e) => e.isDirectory()).length) {
  throw new Error('Registry does not contain every vendored Bencho block.')
}

const ownFiles = readdirSync('src/blocks').filter((f) => f.endsWith('.tsx'))
const ownByFile = new Map(ownDefs.map((d) => [d.file, d]))
if (ownByFile.size !== ownDefs.length) throw new Error('Duplicate file names in own block definitions.')
for (const f of ownFiles) {
  const name = f.replace('.tsx', '')
  const d = ownByFile.get(name)
  if (!d) throw new Error(`Block source src/blocks/${f} is missing a matching catalog entry.`)
}
if (ownDefs.length !== ownFiles.length) throw new Error('Catalog contains own blocks without a matching source file.')

for (const d of ownDefs) {
  const f = `${d.file}.tsx`
  const { slug, name: title, desc: description, category, tier, motion, a11y, ai, use, avoid, controls, sounds } = d
  if (vendorSlugs.has(slug)) continue
  const flagship = showcaseSet.has(slug)
  const dependencies = dependenciesOf([read(`src/blocks/${f}`), ...coreFiles.map(({ content }) => content)])
  const own = file(`src/blocks/${f}`, read(`src/blocks/${f}`).replaceAll("'../lib/", "'./lib/"), tacto(f))
  const meta = { license: 'MIT', author: 'Tacto' }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies: dependenciesOf([own.content, ...coreFiles.map(({ content }) => content)]), ...dependencyFields([own.content, ...coreFiles.map(({ content }) => content)]), files: [own, ...coreFiles], meta })
  items.push({ name: slug, type: 'registry:block', title, description, category, tier, motion, a11y, ai, use, avoid, flagship, controls, sounds, dependencies, file: d.file, code: own.content, meta, origin: 'Tacto' })
}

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
  const packagedCode = embedImages(code, slug)
  const meta = { license: 'MIT', author: 'Lorenzo Cabra', notice: 'components/tacto/LICENSES.txt' }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies, ...dependencyFields([code]), files: [file(path, retarget(packagedCode), targetOf(path, vendor)), ...styles, license], meta })
  const { motion = '', a11y = '', use = '', avoid = '' } = benchoDetails[slug] ?? {}
  const ai = `Copy it as-is: it is self-contained and preserves the original interaction. Besides React, ${dependencies.length ? `it uses ${dependencies.join(' and ')}` : 'it needs no extra dependencies'}; keep the MIT notices.`
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'free', flagship: showcaseSet.has(slug), motion, a11y, ai, use, avoid, file: component, dir: slug, code: retarget(code), path, exportName, dependencies, meta, origin: 'Bencho' })
}

// curatedRows imported directly from src/blocks/curated-data.ts
if (curatedRows.length !== readdirSync('src/blocks/curated', { withFileTypes: true }).filter((e) => e.isDirectory()).length) {
  throw new Error('Registry does not contain every curated block directory.')
}
for (const [slug, component, title, category, description, motion, a11y, use, avoid] of curatedRows) {
  const dir = `src/blocks/curated/${slug}`
  const path = `${dir}/${component}.tsx`
  const code = read(path)
  const packagedCode = embedImages(code, slug)
  const dependencies = dependenciesOf([code])
  const styles = importNames(code).filter((name) => name.startsWith('.') && name.endsWith('.css')).map((name) => file(posix.join(dir, name), `@import '../tacto-tokens.css';\n\n${read(posix.join(dir, name))}`, targetOf(posix.join(dir, name), 'src/blocks/curated')))
  const holder = code.match(/^\/\/ Copyright \(c\) (?:\d{4} )?(.+?) \(MIT\)/)?.[1] ?? 'Upstream MIT authors'
  const meta = { license: 'MIT', author: `${holder} (adapted by Tacto)`, notice: 'components/tacto/LICENSES.txt' }
  const origin = holder.includes('&') ? 'Magic UI / Motion Primitives' : holder === 'ibelick' ? 'Motion Primitives' : holder === 'Magic UI' ? 'Magic UI' : 'SmoothUI'
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies, ...dependencyFields([code]), files: [file(path, packagedCode, targetOf(path, 'src/blocks/curated')), ...styles, tactoTokens, license], meta })
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'free', flagship: showcaseSet.has(slug), exportName: component, file: component, dir: slug, motion, a11y, use, avoid, ai: `Copy it as-is: it is self-contained, inherits the active spring inside FeelProvider, and reads colors from CSS theme variables. Besides React, ${dependencies.length ? `it uses ${dependencies.join(' and ')}` : 'it needs no extra dependencies'}.`, code, path, dependencies, meta, origin })
}

writeFileSync(`${out}/registry.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'tacto', homepage: base || 'https://github.com/sfaaf131/bali', items: items.map(({ name, type, title, description, meta, origin }) => ({ name, type, title, description, meta: { ...meta, origin } })) }, null, 2))

writeFileSync(`${out}/catalog.json`, JSON.stringify({
  name: 'tacto', version: pkgVersion, homepage: publicSite, total: items.length,
  items: items.map((i) => ({
    slug: i.name, name: i.title, file: i.file,
    ...(i.dir ? { dir: i.dir, exportName: i.exportName } : {}),
    description: i.description, category: i.category,
    origin: i.origin, license: 'MIT', author: i.meta?.author ?? 'Tacto', flagship: i.flagship,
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
  code = code.replace(/^[ \t]+$/gm, '')
  // A cross-import without a rewrite compiles in TypeScript but emits a .ts
  // specifier the runtime cannot resolve, so coverage is checked, not manual.
  const stale = [...code.matchAll(/(?:from|import)\s*\(?\s*["']((?:\.{1,2}\/)[^"']*\.tsx?)["']/g)].map((m) => m[1])
  if (stale.length) throw new Error(`${source} emits unresolved .ts specifiers: ${[...new Set(stale)].join(', ')}. Add a rewrite pair in build-registry.mjs.`)
  writeFileSync(target, `// Generated by scripts/build-registry.mjs from ${source}. Do not edit directly.\n${code}`)
}
runtime('src/lib/dna.ts', 'scripts/dna-runtime.mjs')
runtime('src/platform/ai-engine.ts', 'scripts/ai-engine-runtime.mjs')
runtime('src/platform/billing.ts', 'scripts/billing-runtime.mjs', [["'./ai-engine.ts'", "'./ai-engine-runtime.mjs'"]])
runtime('src/platform/billing-provider.ts', 'scripts/billing-provider-runtime.mjs', [["'./billing.ts'", "'./billing-runtime.mjs'"]])
runtime('src/platform/compiler.ts', 'scripts/compiler-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
runtime('src/platform/upgrade.ts', 'scripts/upgrade-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
writeFileSync(`${out}/recipes.json`, JSON.stringify({ name: 'tacto-layout-recipes', version: pkgVersion, total: LAYOUT_RECIPES.length, recipes: LAYOUT_RECIPES }, null, 2))
const expectedBundles = new Set([...items.map((item) => item.name), 'core', 'catalog', 'registry', 'dna', 'dna-presets', 'recipes'])
for (const removed of pruneStaleBundles(out, expectedBundles)) console.log(`registry: removed stale ${removed}`)

const head = `# Tacto

> Open-source library of interactive React blocks under the MIT license. The MIT license and third-party notices live at /licenses.txt.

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
- [Layout recipes](${publicSite}/r/recipes.json) — inspect with \`npx -y github:sfaaf131/bali recipe <id>\` and install a full recipe with \`npx -y github:sfaaf131/bali add --recipe <id>\`
- [Agent Skill (SKILL.md)](${publicSite}/skill.md) — save as \`.agents/skills/tacto/SKILL.md\` or install with \`npx skills add sfaaf131/bali\`
- [MCP Server Card](${publicSite}/.well-known/mcp/server-card.json)
- [Third-party licenses & attributions (MIT, CC0, Unsplash, OFL)](${publicSite}/licenses.txt)
- Read-only MCP server: \`POST ${publicSite}/api/mcp\` (Streamable HTTP, zero install) or \`npx -y github:sfaaf131/bali mcp\` (stdio).
- Deterministic visual auditor: \`npx -y github:sfaaf131/bali vision --url <url>\` (allows localhost and the public Tacto host by default; pass \`--allow-origin <origin>\` for your own deployment or remote URL; needs \`playwright\` and \`@axe-core/playwright\` in the target project plus \`npx playwright install chromium\`; in this repo: \`npm run vision -- --url <url>\`).
`)

writeFileSync('public/skill.md', read('skills/tacto/SKILL.md'))
mkdirSync('public/.well-known/mcp', { recursive: true })
writeFileSync('public/.well-known/mcp/server-card.json', JSON.stringify({
  $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
  name: 'io.github.sfaaf131/tacto',
  title: 'Tacto Connect',
  version: pkgVersion,
  description: 'Read-only MCP for Tacto: 111 MIT React blocks, W3C DTCG tokens, layout recipes, and CSS audit.',
  license: 'MIT',
  homepage: publicSite,
  repository: { url: 'https://github.com/sfaaf131/bali', source: 'github' },
  documentation: `${publicSite}/docs#agents`,
  skill: `${publicSite}/skill.md`,
  authentication: { required: false },
  remotes: [
    { type: 'streamable-http', url: `${publicSite}/api/mcp` },
  ],
  capabilities: {
    tools: 9,
    resources: 9,
    resourceTemplates: 2,
    prompts: 3,
    readOnly: true,
  },
}, null, 2) + '\n')

writeFileSync('public/llms-full.txt', `${head}
${items.map((i) => `## ${i.title} (${i.name})
Category: ${i.category} · License: MIT
${i.description}
${i.path ? `- License: [MIT](${publicSite}/licenses.txt)
- Registry bundle with styles & assets: [${i.name}.json](${publicSite}/r/${i.name}.json)
- Usage: \`import { ${i.exportName} } from '@/components/tacto/${i.name}/${i.path.split('/').pop().replace(/\.tsx$/, '')}'\`
- Dependencies besides React: ${i.dependencies.join(', ') || 'none'}
- When to use: ${i.use}
- When not to use: ${i.avoid}
- Motion: ${i.motion}
- Accessibility: ${i.a11y}` : `- When to use: ${i.use}
- When not to use: ${i.avoid}
- Motion: ${i.motion}
- Accessibility: ${i.a11y}
- Notes for agents: ${i.ai}`}

\`\`\`tsx
${i.code.trim()}
\`\`\`
`).join('\n')}`)

const routes = ['/', '/blocks', '/docs', '/changelog', '/cloud', '/llms.txt', '/skill.md', ...items.map((item) => `/b/${item.name}`)]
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
