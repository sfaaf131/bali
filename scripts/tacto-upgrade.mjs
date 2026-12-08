// Tacto Upgrade en local: auditoría de solo lectura. No ejecuta ni modifica el código analizado.
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { auditCssAndMarkup } from './upgrade-runtime.mjs'

const SKIP = new Set(['node_modules', '.git', 'dist', '.next', 'build', 'coverage', '.tacto-mission'])
const MAX_FILES = 200
const MAX_BYTES = 200 * 1024
const SKINS = ['tacto', 'cobalto', 'bosque', 'chicle', 'lima']
const KEEP_PROJECT_LEVEL = new Set(['INCONSISTENT_RADII', 'MISSING_REDUCED_MOTION', 'GLASSMORPHISM_OVERUSE'])

function walk(root) {
  const files = []
  const skipped = { tooLarge: 0, overLimit: 0 }
  const stack = [root]
  while (stack.length) {
    const dir = stack.pop()
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => b.name.localeCompare(a.name))) {
      if (entry.isSymbolicLink()) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) { if (!SKIP.has(entry.name)) stack.push(full); continue }
      if (!/\.(css|tsx|jsx)$/i.test(entry.name)) continue
      if (files.length >= MAX_FILES) { skipped.overLimit++; continue }
      if (lstatSync(full).size > MAX_BYTES) { skipped.tooLarge++; continue }
      files.push(full)
    }
  }
  return { files, skipped }
}

function detectFrameworks(root) {
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    const deps = { ...pkg.dependencies, ...pkg.devDependencies }
    return ['react', 'vite', 'next', 'tailwindcss', 'motion', 'framer-motion'].filter((name) => name in deps)
  } catch { return [] }
}

export function auditProjectDir({ dir, skin = 'tacto' }) {
  if (!SKINS.includes(skin)) throw new Error(`Piel desconocida: ${skin}. Usa ${SKINS.join(', ')}.`)
  const root = resolve(dir)
  if (!lstatSync(root).isDirectory()) throw new Error(`${root} no es una carpeta.`)
  const { files, skipped } = walk(root)
  const findings = []
  const css = []
  let base
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const path = relative(root, file)
    const isCss = /\.css$/i.test(file)
    if (isCss) css.push(text)
    const report = auditCssAndMarkup({ css: isCss ? text : '', tsx: isCss ? '' : text, skin })
    base ??= report
    for (const f of report.findings) if (!KEEP_PROJECT_LEVEL.has(f.code)) findings.push({ ...f, path })
  }
  const project = auditCssAndMarkup({ css: css.join('\n'), skin })
  for (const f of project.findings) if (KEEP_PROJECT_LEVEL.has(f.code)) findings.push(f)
  const errors = findings.filter((f) => f.severity === 'error').length
  const summary = {
    totalFindings: findings.length, errors, warnings: findings.length - errors,
    hardcodedColorsCount: project.summary.hardcodedColorsCount, distinctRadiiCount: project.summary.distinctRadiiCount,
  }
  const brief = auditCssAndMarkup({ skin })
  return {
    dir: root, skin, frameworks: detectFrameworks(root), filesScanned: files.length, skipped, summary, findings,
    suggestedTokensCss: brief.suggestedTokensCss,
    upgradeBrief: [`# Tacto Upgrade: ${root}`, '', `${errors} errores y ${summary.warnings} avisos en ${files.length} archivos.`, '',
      ...findings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1)).slice(0, 60).map((f) => `- [${f.severity}] ${f.code}${f.path ? ` en ${f.path}${f.line ? `:${f.line}` : ''}` : ''}: ${f.message} Arreglo: ${f.fix}`)].join('\n'),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2)
    const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
    const dir = flag('--dir')
    if (!dir) throw new Error('Falta --dir. Uso: npm run upgrade-audit -- --dir <carpeta> [--skin tacto|cobalto|bosque|chicle|lima] [--json]')
    const report = auditProjectDir({ dir, skin: flag('--skin') ?? 'tacto' })
    if (args.includes('--json')) console.log(JSON.stringify(report, null, 2))
    else {
      console.log(`Tacto Upgrade · ${report.dir}`)
      console.log(`Frameworks: ${report.frameworks.join(', ') || 'ninguno detectado'} · archivos analizados: ${report.filesScanned}`)
      console.log(`Resultado: ${report.summary.errors} errores, ${report.summary.warnings} avisos, ${report.summary.hardcodedColorsCount} colores a mano, ${report.summary.distinctRadiiCount} radios distintos`)
      console.log(`\n${report.upgradeBrief}`)
    }
    process.exit(report.summary.errors > 0 ? 1 : 0)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
