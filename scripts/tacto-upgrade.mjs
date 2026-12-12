// Local Tacto Upgrade CLI: read-only static CSS/TSX audit. Never executes or modifies target files.
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { auditCssAndMarkup } from './upgrade-runtime.mjs'

const SKIP = new Set(['node_modules', '.git', 'dist', '.next', 'build', 'coverage', '.tacto-mission'])
const MAX_FILES = 200
const MAX_BYTES = 200 * 1024
const SKINS = ['tacto', 'cobalto', 'bosque', 'chicle', 'lima']
const KEEP_PROJECT_LEVEL = new Set(['INCONSISTENT_RADII', 'MISSING_REDUCED_MOTION', 'GLASSMORPHISM_OVERUSE'])

const pluralize = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`

export function auditCoverage({ filesScanned, skipped }) {
  const filesSkipped = skipped.tooLarge + skipped.overLimit + skipped.unreadable
  if (!filesSkipped) return null
  const reasons = []
  if (skipped.tooLarge) reasons.push(`${skipped.tooLarge} too large`)
  if (skipped.overLimit) reasons.push(`${skipped.overLimit} over the ${MAX_FILES}-file limit`)
  if (skipped.unreadable) reasons.push(`${skipped.unreadable} unreadable`)
  const filesTotal = filesScanned + filesSkipped
  const reasonText = reasons.join(', ')
  return {
    filesScanned,
    filesSkipped,
    filesTotal,
    reasons,
    brief: `Coverage: ${pluralize(filesScanned, 'file')} read; ${pluralize(filesSkipped, 'file')} skipped (${reasonText}).`,
    cli: `coverage: ${filesScanned} of ${pluralize(filesTotal, 'file')} read (${reasonText} skipped)`,
  }
}

function walk(root) {
  const files = []
  const skipped = { tooLarge: 0, overLimit: 0, unreadable: 0 }
  const stack = [root]
  while (stack.length) {
    const dir = stack.pop()
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { skipped.unreadable++; continue }
    for (const entry of entries.sort((a, b) => b.name.localeCompare(a.name))) {
      if (entry.isSymbolicLink()) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) { if (!SKIP.has(entry.name)) stack.push(full); continue }
      if (!/\.(css|tsx|jsx)$/i.test(entry.name)) continue
      if (files.length >= MAX_FILES) { skipped.overLimit++; continue }
      try {
        if (lstatSync(full).size > MAX_BYTES) { skipped.tooLarge++; continue }
      } catch { skipped.unreadable++; continue }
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
  if (!SKINS.includes(skin)) throw new Error(`Unknown preset: ${skin}. Use ${SKINS.join(', ')}.`)
  const root = resolve(dir)
  if (!lstatSync(root).isDirectory()) throw new Error(`${root} is not a directory.`)
  const { files, skipped } = walk(root)
  const findings = []
  const css = []
  let base
  let scanned = 0
  for (const file of files) {
    let text
    try { text = readFileSync(file, 'utf8') } catch { skipped.unreadable++; continue }
    scanned++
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
  const coverage = auditCoverage({ filesScanned: scanned, skipped })
  return {
    dir: root, skin, frameworks: detectFrameworks(root), filesScanned: scanned, skipped, summary, findings,
    suggestedTokensCss: brief.suggestedTokensCss,
    upgradeBrief: [`# Tacto Upgrade: ${root}`, '', `${errors} errors and ${summary.warnings} warnings across ${scanned} files.`, ...(coverage ? [coverage.brief] : []), '',
      ...findings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1)).slice(0, 60).map((f) => `- [${f.severity}] ${f.code}${f.path ? ` in ${f.path}${f.line ? `:${f.line}` : ''}` : ''}: ${f.message} Fix: ${f.fix}`)].join('\n'),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2)
    const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
    const dir = flag('--dir')
    if (!dir) throw new Error('Missing --dir. Usage: npm run upgrade-audit -- --dir <folder> [--skin tacto|cobalto|bosque|chicle|lima] [--json]')
    const report = auditProjectDir({ dir, skin: flag('--skin') ?? 'tacto' })
    if (args.includes('--json')) console.log(JSON.stringify(report, null, 2))
    else {
      console.log(`Tacto Upgrade · ${report.dir}`)
      console.log(`Frameworks: ${report.frameworks.join(', ') || 'none detected'} · files scanned: ${report.filesScanned}`)
      console.log(`Summary: ${report.summary.errors} errors, ${report.summary.warnings} warnings, ${report.summary.hardcodedColorsCount} hardcoded colors, ${report.summary.distinctRadiiCount} distinct radii`)
      console.log(`\n${report.upgradeBrief}`)
    }
    process.exit(report.summary.errors > 0 ? 1 : 0)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
