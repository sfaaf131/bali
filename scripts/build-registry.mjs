// Genera un registro compatible con shadcn en public/r a partir del código real de los bloques.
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

const coreFiles = [['src/lib/feel.tsx', 'lib/feel.tsx'], ['src/lib/sound.ts', 'lib/sound.ts'], ['src/lib/canvas.ts', 'lib/canvas.ts'], ['src/blocks/blocks.css', 'blocks.css']].map(([path, target]) => file(path, read(path), tacto(target)))
write('core', {
  name: 'core', type: 'registry:lib', title: 'Tacto: núcleo',
  description: 'Resorte global, estilos base y utilidades para los bloques propios de Tacto.',
  dependencies: dependenciesOf(coreFiles.map(({ content }) => content)),
  files: coreFiles,
})
const catalog = read('src/blocks/index.ts')
const index = catalog + read('src/blocks/more.ts') + read('src/blocks/more2.ts')
const items = []
const vendor = 'src/vendor/bencho'
const vendorRows = [...read('src/blocks/bencho.ts').matchAll(/^\s*\['([^']+)', '([^']+)', '([^']+)', '([^']+)', '([^']+)', '([^']+)'\],$/gm)]
const vendorSlugs = new Set(vendorRows.map(([, slug]) => slug))
if (vendorSlugs.size !== readdirSync(vendor, { withFileTypes: true }).filter((e) => e.isDirectory()).length) {
  throw new Error('El registro no contiene todos los bloques de Bencho.')
}
for (const f of readdirSync('src/blocks').filter((f) => f.endsWith('.tsx'))) {
  const name = f.replace('.tsx', '')
  const m = index.match(new RegExp(`slug: '([^']+)', (?:flagship: true, )?file: '${name}', name: '([^']+)'[^\\n]*\\n\\s*desc: '([^']+)'`))
  if (!m) continue
  const [, slug, title, description] = m
  if (vendorSlugs.has(slug)) continue
  const meta = (k) => index.slice(m.index).match(new RegExp(`${k}: '((?:[^'\\\\]|\\\\.)*)'`))?.[1].replace(/\\'/g, "'") ?? ''
  const next = index.indexOf("slug: '", m.index + m[0].length)
  const chunk = index.slice(m.index, next === -1 ? undefined : next)
  const controls = [...chunk.matchAll(/\bc\('([^']*)', '((?:[^'\\]|\\.)*)', (-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)(?:, '([^']*)')?\)/g)].map(([, key, label, min, max, step, value, unit]) => ({ key, label: label.replace(/\\'/g, "'"), min: +min, max: +max, step: +step, value: +value, ...(unit ? { unit } : {}) }))
  const sounds = [...(chunk.match(/sounds: \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((s) => s[1])
  const flagship = /flagship: true/.test(m[0])
  const dependencies = dependenciesOf([read(`src/blocks/${f}`), ...coreFiles.map(({ content }) => content)])
  const info = { category: meta('category'), tier: meta('tier'), motion: meta('motion'), a11y: meta('a11y'), ai: meta('ai'), use: meta('use'), avoid: meta('avoid') }
  const own = file(`src/blocks/${f}`, read(`src/blocks/${f}`).replaceAll("'../lib/", "'./lib/"), tacto(f))
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies: dependenciesOf([own.content, ...coreFiles.map(({ content }) => content)]), files: [own, ...coreFiles] })
  items.push({ name: slug, type: 'registry:block', title, description, ...info, flagship, controls, sounds, dependencies, code: own.content })
}
const license = file('public/licencias.txt', read('public/licencias.txt'), tacto('LICENSES.txt'))
const targetOf = (path, root) => tacto(posix.relative(root, path).replace('bencho-tokens.css', 'tokens.css'))
const retarget = (code) => code.replaceAll('bencho-tokens.css', 'tokens.css')
for (const [, slug, component, exportName, title, category, description] of vendorRows) {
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
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'gratis', flagship: false, code, path, exportName, dependencies, meta })
}
const curatedRows = [...read('src/blocks/curated.ts').matchAll(/^\s*\['([^']+)', '([^']+)', '([^']+)', '([^']+)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\],$/gm)]
for (const [, slug, component, title, category, description, motion, a11y, use, avoid] of curatedRows) {
  const dir = `src/blocks/curated/${slug}`
  const path = `${dir}/${component}.tsx`
  const code = read(path)
  const packagedCode = code.replace(/(["'])(\/(?:blocks|crowd|lab)\/[^"']+\.jpg)\1/g, (_, quote, asset) => `${quote}data:image/jpeg;base64,${readFileSync(`public${asset}`).toString('base64')}${quote}`)
  const dependencies = dependenciesOf([code])
  const styles = importNames(code).filter((name) => name.startsWith('.') && name.endsWith('.css')).map((name) => file(posix.join(dir, name), read(posix.join(dir, name)), targetOf(posix.join(dir, name), 'src/blocks/curated')))
  const meta = { license: 'MIT', author: 'Tacto' }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies, files: [file(path, packagedCode, targetOf(path, 'src/blocks/curated')), ...styles, license], meta })
  items.push({ name: slug, type: 'registry:block', title, description, category, tier: 'gratis', flagship: false, exportName: component, motion, a11y, use, avoid, ai: `Cópialo tal cual: es autocontenido, hereda el resorte activo si está dentro de FeelProvider y toma sus colores de las variables del tema. Además de React, ${dependencies.length ? `usa ${dependencies.join(' y ')}` : 'no requiere dependencias extra'}.`, code, path, dependencies, meta })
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
  writeFileSync(target, `// Generado por scripts/build-registry.mjs a partir de ${source}. No lo edites.\n${code}`)
}
runtime('src/lib/dna.ts', 'scripts/dna-runtime.mjs')
runtime('src/platform/ai-engine.ts', 'scripts/ai-engine-runtime.mjs')
runtime('src/platform/billing.ts', 'scripts/billing-runtime.mjs', [["'./ai-engine.ts'", "'./ai-engine-runtime.mjs'"]])
runtime('src/platform/compiler.ts', 'scripts/compiler-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
runtime('src/platform/upgrade.ts', 'scripts/upgrade-runtime.mjs', [["'../lib/dna.ts'", "'./dna-runtime.mjs'"]])
writeFileSync(`${out}/recipes.json`, JSON.stringify({ name: 'tacto-layout-recipes', version: '2.0.0', total: LAYOUT_RECIPES.length, recipes: LAYOUT_RECIPES }, null, 2))

const head = `# Tacto

> Biblioteca de bloques React interactivos bajo licencia MIT. Los avisos de licencia de terceros están en /licencias.txt.

## Instalación
- Con el registro: \`npx shadcn@latest add ${publicSite}/r/<bloque>.json\`. Cada instalador incluye sus archivos compartidos.
- Bloques propios: importa \`components/tacto/blocks.css\` y envuelve la app en \`<FeelProvider>\` de \`components/tacto/lib/feel.tsx\`. Sus estilos usan variables CSS de Tacto y clases con prefijo \`tb-\`.
- Bloques con estilos propios: el instalador los deja en \`components/tacto/<bloque>/\` con sus dependencias, estilos, el aviso MIT (\`components/tacto/LICENSES.txt\`) y las imágenes de ejemplo. Usa \`class="dark"\` o \`data-theme="dark"\` para el tema oscuro.

## Reglas para agentes (bloques propios)
- Usa \`useFeel().spring\` para toda transición con resorte; no escribas resortes propios.
- Los sonidos con \`play(nombre)\` son opcionales y están silenciados por defecto hasta que el usuario los activa; como mucho uno por interacción, y \`success\` y \`error\` solo en resultados.
- No cambies los nombres de clases \`tb-\` ni fijes colores: usa las variables.
- Lee "cuándo no usarlo" antes de elegir un bloque.
`
const cats = [...new Set(items.map((i) => i.category))]
writeFileSync('public/llms.txt', `${head}
## Bloques
${cats.map((c) => `### ${c}\n${items.filter((i) => i.category === c).map((i) => `- [${i.title}](${publicSite}/b/${i.name}) (MIT): ${i.description}`).join('\n')}`).join('\n\n')}

## Más
- [Ficha completa de todos los bloques, con código](${publicSite}/llms-full.txt)
- [Índice del registro](${publicSite}/r/registry.json)
- [Manifiesto estructurado del catálogo](${publicSite}/r/catalog.json)
- [Identidad de diseño en W3C DTCG 2025.10](${publicSite}/r/dna.json)
- [Recetas de disposición](${publicSite}/r/recipes.json)
- [Licencias y atribuciones de terceros (MIT, CC0, Unsplash, OFL)](${publicSite}/licencias.txt)
- Servidor MCP de solo lectura: \`node scripts/mcp-server.mjs\` (stdio) o \`POST ${publicSite}/api/mcp\` (Streamable HTTP).
- Auditor visual determinista: \`npm run vision -- --url <url>\`.
- Skill instalable para editores: en desarrollo.
`)
writeFileSync('public/llms-full.txt', `${head}
${items.map((i) => `## ${i.title} (${i.name})
Categoría: ${i.category} · Licencia: MIT
${i.description}
${i.meta ? `- Licencia: [MIT](${publicSite}/licencias.txt)
- Instalador con estilos y recursos: [${i.name}.json](${publicSite}/r/${i.name}.json)
- Uso: \`import { ${i.exportName} } from '@/components/tacto/${i.name}/${i.path.split('/').pop().replace(/\.tsx$/, '')}'\`
- Dependencias aparte de React: ${i.dependencies.join(', ') || 'ninguna'}` : `- Cuándo usarlo: ${i.use}
- Cuándo no: ${i.avoid}
- Movimiento: ${i.motion}
- Accesibilidad: ${i.a11y}
- Notas para el agente: ${i.ai}`}

\`\`\`tsx
${i.code.trim()}
\`\`\`
`).join('\n')}`)
const routes = ['/', '/bloques', '/docs', '/novedades', '/llms.txt', ...items.map((item) => `/b/${item.name}`)]
writeFileSync('public/robots.txt', `User-agent: *
Allow: /

Sitemap: ${publicSite}/sitemap.xml
`)
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${publicSite}${route}</loc></url>`).join('\n')}
</urlset>
`)
console.log(`registro: ${items.length} bloques + core`)
