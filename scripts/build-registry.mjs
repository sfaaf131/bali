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
  files: [file('src/lib/feel.tsx', 'src/lib/feel.tsx'), file('src/lib/sound.ts', 'src/lib/sound.ts'), file('src/blocks/blocks.css', 'src/blocks/blocks.css')],
})
const index = read('src/blocks/index.ts')
const items = []
for (const f of readdirSync('src/blocks').filter((f) => f.endsWith('.tsx'))) {
  const name = f.replace('.tsx', '')
  const m = index.match(new RegExp(`slug: '([^']+)', file: '${name}', name: '([^']+)'[^\\n]*\\n\\s*desc: '([^']+)'`))
  if (!m) continue
  const [, slug, title, description] = m
  write(slug, { name: slug, type: 'registry:block', title, description, dependencies: ['motion', 'lucide-react'], registryDependencies: [`${base}/r/core.json`], files: [file(`src/blocks/${f}`, `src/blocks/${f}`)] })
  items.push({ name: slug, type: 'registry:block', title, description })
}
writeFileSync(`${out}/registry.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'tacto', homepage: base, items }, null, 2))
console.log(`registro: ${items.length} bloques + core`)
