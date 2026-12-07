// Genera un registro compatible con shadcn en public/r a partir del código real de los bloques.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const out = 'public/r'
mkdirSync(out, { recursive: true })
const read = (p) => readFileSync(p, 'utf8')
const file = (path, target) => ({ path, type: 'registry:file', target, content: read(path) })
const base = process.env.TACTO_URL ?? 'http://localhost:5173'
const write = (name, item) => writeFileSync(`${out}/${name}.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...item }, null, 2))

write('core', {
  name: 'core', type: 'registry:lib', title: 'Tacto: núcleo',
  description: 'Resorte global, sonidos sintetizados y estilos base de los bloques.',
  dependencies: ['motion', 'lucide-react'],
  files: [file('src/lib/feel.tsx', 'src/lib/feel.tsx'), file('src/lib/sound.ts', 'src/lib/sound.ts'), file('src/lib/canvas.ts', 'src/lib/canvas.ts'), file('src/blocks/blocks.css', 'src/blocks/blocks.css')],
})
const index = read('src/blocks/index.ts') + read('src/blocks/more.ts') + read('src/blocks/more2.ts')
const items = []
for (const f of readdirSync('src/blocks').filter((f) => f.endsWith('.tsx'))) {
  const name = f.replace('.tsx', '')
  const m = index.match(new RegExp(`slug: '([^']+)', file: '${name}', name: '([^']+)'[^\\n]*\\n\\s*desc: '([^']+)'`))
  if (!m) continue
  const [, slug, title, description] = m
  const meta = (k) => index.slice(m.index).match(new RegExp(`${k}: '((?:[^'\\\\]|\\\\.)*)'`))?.[1].replace(/\\'/g, "'") ?? ''
  const info = { category: meta('category'), tier: meta('tier'), motion: meta('motion'), a11y: meta('a11y'), ai: meta('ai'), use: meta('use'), avoid: meta('avoid') }
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies: ['motion', 'lucide-react'], registryDependencies: [`${base}/r/core.json`], files: [file(`src/blocks/${f}`, `src/blocks/${f}`)] })
  items.push({ name: slug, type: 'registry:block', title, description, ...info, code: read(`src/blocks/${f}`) })
}
writeFileSync(`${out}/registry.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'tacto', homepage: base, items: items.map(({ name, type, title, description }) => ({ name, type, title, description })) }, null, 2))

const head = `# Tacto

> Bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento con un solo resorte global. Cada bloque es un archivo que se copia al proyecto.

## Instalación
- Con el registro: \`npx shadcn@latest add ${base}/r/<bloque>.json\` (instala también el núcleo).
- A mano: \`npm install motion lucide-react\`, copiar \`src/lib/feel.tsx\`, \`src/lib/sound.ts\`, \`src/lib/canvas.ts\` y \`src/blocks/blocks.css\`; envolver la app en \`<FeelProvider>\`.
- Los estilos usan variables CSS (\`--bg\`, \`--surface\`, \`--sunken\`, \`--ink\`, \`--muted\`, \`--line\`, \`--line-strong\`, \`--accent\`, \`--accent-ink\`, \`--ok\`, \`--bad\`) y clases con prefijo \`tb-\`.

## Reglas para agentes
- Usa \`useFeel().spring\` para toda transición con resorte; no escribas resortes propios.
- Un sonido por interacción con \`play(nombre)\`. \`success\` y \`error\` solo en resultados.
- No cambies los nombres de clases \`tb-\` ni fijes colores: usa las variables.
- Lee "cuándo no usarlo" antes de elegir un bloque.
`
const cats = [...new Set(items.map((i) => i.category))]
writeFileSync('public/llms.txt', `${head}
## Bloques
${cats.map((c) => `### ${c}\n${items.filter((i) => i.category === c).map((i) => `- [${i.title}](${base}/b/${i.name}) (${i.tier}): ${i.description}`).join('\n')}`).join('\n\n')}

## Más
- [Ficha completa de todos los bloques, con código](${base}/llms-full.txt)
- [Índice del registro](${base}/r/registry.json)
- MCP y skill: en desarrollo.
`)
writeFileSync('public/llms-full.txt', `${head}
${items.map((i) => `## ${i.title} (${i.name})
Categoría: ${i.category} · Plan: ${i.tier}
${i.description}
- Cuándo usarlo: ${i.use}
- Cuándo no: ${i.avoid}
- Movimiento: ${i.motion}
- Accesibilidad: ${i.a11y}
- Notas para el agente: ${i.ai}

\`\`\`tsx
${i.code.trim()}
\`\`\`
`).join('\n')}`)
console.log(`registro: ${items.length} bloques + core`)
