// Verifies `npm run registry` leaves every generated artifact unchanged, so the documented
// one-command gate also catches stale checked-in registry files.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'

const ROOTS = [
  'public/r',
  'public/llms.txt',
  'public/llms-full.txt',
  'public/skill.md',
  'public/.well-known/mcp/server-card.json',
  'public/robots.txt',
  'public/sitemap.xml',
  'scripts/dna-runtime.mjs',
  'scripts/compiler-runtime.mjs',
  'scripts/upgrade-runtime.mjs',
  'scripts/ai-engine-runtime.mjs',
  'scripts/billing-runtime.mjs',
  'scripts/billing-provider-runtime.mjs',
]

const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const snapshot = () => {
  const map = new Map()
  const visit = (path) => {
    if (!existsSync(path)) return
    if (statSync(path).isDirectory()) for (const name of readdirSync(path).sort()) visit(`${path}/${name}`)
    else map.set(path, hash(path))
  }
  for (const root of ROOTS) visit(root)
  return map
}

const before = snapshot()
execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'scripts/build-registry.mjs'], { stdio: 'inherit' })
const after = snapshot()
const changed = []
for (const [path, digest] of after) if (before.get(path) !== digest) changed.push(path)
for (const path of before.keys()) if (!after.has(path)) changed.push(path)
if (changed.length) {
  console.error(`Generated files are stale. Run "npm run registry" and commit the result:\n${changed.map((path) => `- ${path}`).join('\n')}`)
  process.exit(1)
}
console.log(`registry sync check passed (${after.size} generated files)`)
