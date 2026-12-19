#!/usr/bin/env node
// Tacto CLI: zero-dependency entrypoint for MCP stdio, block discovery, shadcn install, tokens, skill, and static audit.
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_ORIGIN as SITE_ORIGIN, DNA_PRESETS, SKINS, analyzeSpring, toCssTokens, toDtcgJson, toTailwindTheme } from '../scripts/dna-runtime.mjs'
import { auditCoverage, auditProjectDir } from '../scripts/tacto-upgrade.mjs'
import { SLUG, fold, searchItems } from '../scripts/catalog-search.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PKG = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const DEFAULT_ORIGIN = (process.env.TACTO_ORIGIN || SITE_ORIGIN).replace(/\/$/, '')
const ORIGIN = /^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/
const SAFE_BUNDLE_URL = /^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?\/r\/[a-z0-9-]+\.json$/

const readCatalog = () => JSON.parse(readFileSync(join(ROOT, 'public/r/catalog.json'), 'utf8'))
const readRecipes = () => JSON.parse(readFileSync(join(ROOT, 'public/r/recipes.json'), 'utf8')).recipes ?? []
const readSkill = () => {
  const source = join(ROOT, 'skills/tacto/SKILL.md')
  return readFileSync(existsSync(source) ? source : join(ROOT, 'public/skill.md'), 'utf8').replaceAll('\r\n', '\n')
}

const VALUE_FLAGS = new Set(['dir', 'target', 'origin', 'category', 'limit', 'format', 'skin', 'recipe'])
const GLOBAL_FLAGS = ['help', 'version', 'json', 'origin']
const COMMAND_FLAGS = {
  mcp: [],
  list: ['category', 'flagship'],
  search: ['category', 'limit'],
  info: [],
  add: ['dry-run', 'recipe'],
  recipes: [],
  recipe: [],
  dna: ['format'],
  skill: ['target', 'dir', 'force'],
  audit: ['dir', 'skin'],
}

function parseFlags(argv, command) {
  const positionals = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (!token.startsWith('-')) { positionals.push(token); continue }
    if (token === '--json' || token === '--dry-run' || token === '--flagship' || token === '--force') { flags[token.slice(2)] = true; continue }
    if (token.startsWith('--')) {
      if (command === 'audit' && (token === '--dir' || token.startsWith('--dir=')) && Object.hasOwn(flags, 'dir')) {
        fail('Specify only one audit directory.')
      }
      const eq = token.indexOf('=')
      if (eq > 2) {
        const key = token.slice(2, eq)
        const value = token.slice(eq + 1)
        if (VALUE_FLAGS.has(key) && !value) fail(`Missing value for --${key}.`)
        flags[key] = value
        continue
      }
      const key = token.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('-')) { flags[key] = next; i++; continue }
      if (VALUE_FLAGS.has(key)) fail(`Missing value for --${key}.`)
      flags[key] = true
      continue
    }
    if (token === '-h') flags.help = true
    else if (token === '-v') flags.version = true
    else fail(`Unknown option "${token}".`)
  }
  const allowed = new Set([...GLOBAL_FLAGS, ...(COMMAND_FLAGS[command] ?? [])])
  for (const key of Object.keys(flags)) {
    if (!allowed.has(key)) fail(`Unknown option "--${key}" for "${command}".`)
  }
  return { positionals, flags }
}

const HELP = `tacto v${PKG.version} — 111 MIT React blocks, spring motion, and MCP for coding agents

Usage:
  tacto mcp [--origin <url>]              Start read-only MCP server over stdio
  tacto list [--category <cat>] [--origin <lib>] [--flagship] [--json]  List blocks (--origin filters by library, e.g. tacto)
  tacto search <query> [--category <cat>] [--limit <n>] [--json]  Search blocks by name, slug, or description
  tacto info <slug> [--json]              Inspect metadata, rules, and install command
  tacto add <slug...> [--recipe <id>] [--dry-run]  Install blocks or a layout recipe via shadcn CLI
  tacto recipes [--json]                  List the curated layout recipes
  tacto recipe <id> [--json]              Inspect a recipe with block metadata and install command
  tacto dna [skin] [--format <fmt>]       Export tokens (dtcg | css | tailwind | summary)
  tacto skill [--target <t>] [--dir <d>]  Install SKILL.md (agents | claude | cursor | print; --force to overwrite)
  tacto audit [dir | --dir <dir>] [--skin <skin>] [--json]  Read-only static CSS/TSX audit
  tacto vision --url <url> [--dna path] [--out dir] [--viewports desktop,mobile] [--allow-origin origin] [--strict]  Deterministic visual auditor (needs playwright + @axe-core/playwright)

Options:
  --origin <url>  Registry origin for info/add/recipe/mcp (default: ${DEFAULT_ORIGIN}); for list it filters by catalog library
  --json          Output structured JSON where supported
  -v, --version   Print version
  -h, --help      Show this help
`

function fail(message, code = 1) {
  const diagnostic = rest.includes('--json') ? JSON.stringify({ error: message }) : `tacto: ${message}`
  process.stderr.write(`${diagnostic}\n`)
  process.exit(code)
}

function runList(flags) {
  const { items } = readCatalog()
  const category = flags.category ? fold(flags.category) : null
  const originFilter = flags.origin !== undefined ? fold(flags.origin) : null
  const filtered = items.filter((item) =>
    (!category || fold(item.category) === category)
    && (!originFilter || fold(item.origin) === originFilter)
    && (!flags.flagship || item.flagship),
  )
  if (flags.json) { process.stdout.write(`${JSON.stringify({ total: filtered.length, items: filtered.map(({ slug, name, category: cat, origin, flagship }) => ({ slug, name, category: cat, origin, flagship })) }, null, 2)}\n`); return }
  for (const item of filtered) process.stdout.write(`${item.slug.padEnd(20)} ${item.category.padEnd(12)} ${item.name}\n`)
  process.stdout.write(`\n${filtered.length} blocks\n`)
}

function runSearch(positionals, flags) {
  const query = positionals.join(' ').trim()
  if (!query) fail('Usage: tacto search <query>')
  const limit = flags.limit ? Number(flags.limit) : 12
  if (!Number.isInteger(limit) || limit < 1 || limit > 111) fail('--limit must be an integer between 1 and 111.')
  const category = flags.category ? fold(flags.category) : null
  const words = fold(query).split(/\s+/).filter(Boolean)
  const scored = searchItems(
    readCatalog().items.filter((item) => !category || fold(item.category) === category),
    words,
  )
  const results = scored.slice(0, limit).map(({ item }) => item)
  if (flags.json) { process.stdout.write(`${JSON.stringify({ total: scored.length, results: results.map(({ slug, name, category: cat, description }) => ({ slug, name, category: cat, description })) }, null, 2)}\n`); return }
  if (!results.length) { process.stdout.write(`No blocks matched "${query}".\n`); return }
  for (const item of results) process.stdout.write(`${item.slug.padEnd(20)} ${item.category.padEnd(12)} ${item.description}\n`)
}

function runInfo(positionals, flags) {
  const slug = positionals[0]
  if (!slug || !SLUG.test(slug)) fail('Usage: tacto info <slug>')
  const origin = resolveOrigin(flags.origin)
  const item = readCatalog().items.find((entry) => entry.slug === slug)
  if (!item) fail(`Unknown block "${slug}". Run "tacto search <query>" to browse.`)
  const install = `npx shadcn@latest add ${origin}/r/${item.slug}.json`
  if (flags.json) { process.stdout.write(`${JSON.stringify({ ...item, install }, null, 2)}\n`); return }
  const lines = [
    `${item.name} (${item.slug}) — ${item.category} · ${item.origin} · ${item.license}`,
    item.description,
    '',
    `Install:      ${install}`,
    `Dependencies: ${item.dependencies?.length ? item.dependencies.join(', ') : 'none (React peer only)'}`,
    item.use ? `When to use:  ${item.use}` : '',
    item.avoid ? `Avoid:        ${item.avoid}` : '',
    item.motion ? `Motion:       ${item.motion}` : '',
    item.a11y ? `A11y:         ${item.a11y}` : '',
  ].filter((line, index, arr) => line !== '' || (index > 0 && arr[index - 1] !== ''))
  process.stdout.write(`${lines.join('\n')}\n`)
}

function resolveOrigin(raw) {
  const value = (raw ? String(raw) : DEFAULT_ORIGIN).replace(/\/$/, '')
  const port = value.match(/:(\d+)$/)?.[1]
  if (!ORIGIN.test(value) || (port !== undefined && Number(port) > 65535)) fail(`Invalid --origin "${value}". Use an http(s) origin without path.`)
  // Plaintext registry fetches are a MITM supply-chain vector: the bundles write executable
  // files into the consumer project. Loopback stays allowed for local development.
  if (value.startsWith('http://') && !/^http:\/\/(localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|\[::1\])(?::\d+)?$/.test(value)) fail(`Refusing plaintext http origin "${value}" for a non-localhost host. Use https.`)
  return value
}

function findRecipe(raw) {
  const id = String(raw ?? '')
  if (!SLUG.test(id)) fail(`Invalid recipe id "${id}".`)
  const recipe = readRecipes().find((entry) => entry.id === id)
  if (!recipe) fail(`Unknown recipe "${id}". Run "tacto recipes" to browse.`)
  return recipe
}

function recipePayload(recipe, flags) {
  const origin = resolveOrigin(flags.origin)
  const catalog = readCatalog().items
  const blocks = recipe.recommendedBlocks.map((slug) => {
    const item = catalog.find((entry) => entry.slug === slug)
    if (!item) fail(`Recipe "${recipe.id}" references unknown block "${slug}".`)
    return { slug: item.slug, name: item.name, category: item.category, origin: item.origin, description: item.description, use: item.use, avoid: item.avoid, a11y: item.a11y }
  })
  const install = `npx shadcn@latest add ${recipe.recommendedBlocks.map((slug) => `${origin}/r/${slug}.json`).join(' ')}`
  const requiresCore = recipe.recommendedBlocks.some((slug) => {
    const item = catalog.find((entry) => entry.slug === slug)
    return item !== undefined && !item.dir
  })
  return { ...recipe, blocks, requiresCore, install }
}

function runRecipes(flags) {
  const list = readRecipes()
  if (flags.json) {
    process.stdout.write(`${JSON.stringify({ total: list.length, recipes: list.map(({ id, name, summary, density, recommendedBlocks }) => ({ id, name, summary, density, recommendedBlocks })) }, null, 2)}\n`)
    return
  }
  for (const recipe of list) process.stdout.write(`${recipe.id.padEnd(24)} ${recipe.density.padEnd(10)} ${recipe.name} — ${recipe.recommendedBlocks.join(', ')}\n`)
  process.stdout.write(`\n${list.length} recipes\n`)
}

function runRecipe(positionals, flags) {
  const id = positionals[0]
  if (!id || positionals.length > 1) fail('Usage: tacto recipe <id>')
  const payload = recipePayload(findRecipe(id), flags)
  if (flags.json) { process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`); return }
  const lines = [
    `${payload.name} (${payload.id}) — ${payload.density} density`,
    payload.summary,
    '',
    `Blocks: ${payload.recommendedBlocks.join(', ')}`,
    `Grid:   ${payload.gridSpec}`,
    ...payload.breakpoints.map((b) => `Breakpoint ${b.query}: ${b.layout}`),
    '',
    'Composition rules:',
    ...payload.compositionRules.map((rule) => `  - ${rule}`),
    'Avoid:',
    ...payload.antiPatterns.map((rule) => `  - ${rule}`),
    '',
    payload.requiresCore ? 'Setup: import components/tacto/blocks.css and wrap the app once in <FeelProvider>. Self-contained blocks keep their bundled styles.' : 'Setup: these blocks are self-contained; keep their bundled styles and components/tacto/LICENSES.txt.',
    `Install: ${payload.install}`,
  ]
  process.stdout.write(`${lines.join('\n')}\n`)
}

function runAdd(positionals, flags) {
  const origin = resolveOrigin(flags.origin)
  const recipeBlocks = flags.recipe !== undefined ? findRecipe(flags.recipe).recommendedBlocks : []
  if (!positionals.length && !recipeBlocks.length) fail('Usage: tacto add <slug...> [--recipe <id>] [--dry-run]')
  const known = new Set(readCatalog().items.map((item) => item.slug))
  const slugs = [...new Set([...recipeBlocks, ...positionals])]
  for (const slug of slugs) {
    if (!SLUG.test(slug) || !known.has(slug)) fail(`Unknown block "${slug}". Run "tacto search ${slug}" to find matching blocks.`)
  }
  const urls = slugs.map((slug) => `${origin}/r/${slug}.json`)
  if (urls.some((url) => !SAFE_BUNDLE_URL.test(url))) fail('Constructed registry URL failed safety validation.')
  const command = `npx shadcn@latest add ${urls.join(' ')}`
  if (flags['dry-run']) { process.stdout.write(`${command}\n`); return }
  const res = process.platform === 'win32'
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npx', 'shadcn@latest', 'add', ...urls], { stdio: 'inherit' })
    : spawnSync('npx', ['shadcn@latest', 'add', ...urls], { stdio: 'inherit' })
  if (res.error) fail(`Failed to launch npx: ${res.error.message}`)
  process.exit(res.status ?? 0)
}

function runDna(positionals, flags) {
  const skin = positionals[0] || 'tacto'
  if (!SKINS.includes(skin)) fail(`Unknown skin "${skin}". Choose one of: ${SKINS.join(', ')}.`)
  const format = flags.format ? String(flags.format) : 'dtcg'
  if (!['dtcg', 'css', 'tailwind', 'summary'].includes(format)) fail('Invalid --format. Use: dtcg, css, tailwind, or summary.')
  const dna = DNA_PRESETS[skin]
  if (format === 'css') { process.stdout.write(`${toCssTokens(dna)}\n`); return }
  if (format === 'tailwind') { process.stdout.write(`${toTailwindTheme(dna)}\n`); return }
  if (format === 'summary') {
    const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
    process.stdout.write(`${dna.name} (${dna.id}) — ${dna.tagline}\nSpring ${dna.motion.preset}: k=${dna.motion.stiffness}, c=${dna.motion.damping}, m=${dna.motion.mass} (${spring.settleMs} ms)\nLight accent ${dna.light.accent} / Dark accent ${dna.dark.accent}\nRecommended: ${dna.recommendedBlocks.join(', ')}\n`)
    return
  }
  process.stdout.write(`${JSON.stringify(toDtcgJson(dna), null, 2)}\n`)
}

function lstatIfExists(path) {
  try {
    return lstatSync(path)
  } catch (error) {
    if (error && error.code === 'ENOENT') return null
    throw error
  }
}

function assertNoSymlinkPath(baseDir, relativePath) {
  let current = baseDir
  for (const segment of relativePath.split('/')) {
    current = join(current, segment)
    const stat = lstatIfExists(current)
    if (!stat) continue
    if (stat.isSymbolicLink()) fail(`Refusing to follow symbolic link at ${current}.`)
  }
}

function isInside(parent, child) {
  const rel = relative(parent, child)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

function runSkill(flags) {
  const target = flags.target ? String(flags.target) : 'agents'
  const content = readSkill()
  if (target === 'print') { process.stdout.write(content); return }
  const relativePath = {
    agents: '.agents/skills/tacto/SKILL.md',
    claude: '.claude/skills/tacto/SKILL.md',
    cursor: '.cursor/rules/tacto.mdc',
  }[target]
  if (!relativePath) fail('Invalid --target. Use: agents, claude, cursor, or print.')
  const requestedDir = resolve(flags.dir ? String(flags.dir) : process.cwd())
  if (!existsSync(requestedDir)) mkdirSync(requestedDir, { recursive: true })
  const baseDir = realpathSync(requestedDir)
  assertNoSymlinkPath(baseDir, relativePath)
  const dest = resolve(baseDir, relativePath)
  if (!isInside(baseDir, dest)) fail('Refusing to write outside target directory.')
  const existing = lstatIfExists(dest)
  if (existing) {
    if (existing.isSymbolicLink()) fail(`Refusing to follow symbolic link at ${dest}.`)
    if (!flags.force) fail(`Skill file already exists at ${dest}. Pass --force to overwrite.`)
  }
  mkdirSync(dirname(dest), { recursive: true })
  const realParent = realpathSync(dirname(dest))
  if (!isInside(baseDir, realParent) && realParent !== baseDir) fail('Refusing to write outside target directory.')
  if (lstatIfExists(dest)?.isSymbolicLink()) fail(`Refusing to follow symbolic link at ${dest}.`)
  const body = target === 'cursor'
    ? content.replace(/^---\n[\s\S]*?\n---\n*/, '---\ndescription: Tacto 111 MIT React blocks, FeelProvider spring motion, and W3C DTCG tokens\nalwaysApply: false\n---\n\n')
    : content
  writeFileSync(dest, body, 'utf8')
  process.stdout.write(`Installed Tacto skill to ${dest}\n`)
}

function runAudit(positionals, flags) {
  if (positionals.length > 1 || (positionals.length && flags.dir !== undefined)) fail('Specify only one audit directory.')
  const dir = flags.dir ?? positionals[0] ?? process.cwd()
  if (!dir.trim()) fail('Missing audit directory.')
  const skin = flags.skin ?? 'tacto'
  let report
  try {
    report = auditProjectDir({ dir, skin })
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not audit directory.')
  }
  if (report.summary.errors > 0) process.exitCode = 1
  if (flags.json) { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); return }
  process.stdout.write(`Tacto audit (${report.skin}): ${report.filesScanned} files, ${report.summary.errors} errors, ${report.summary.warnings} warnings\n`)
  const coverage = auditCoverage(report)
  if (coverage) process.stdout.write(`  ${coverage.cli}\n`)
  for (const finding of report.findings.slice(0, 20)) {
    const loc = finding.path ? `${finding.path}${finding.line ? `:${finding.line}` : ''}` : finding.file
    process.stdout.write(`  [${finding.severity}] ${finding.code} (${loc}) — ${finding.message}\n`)
  }
  if (report.findings.length > 20) process.stdout.write(`  ...and ${report.findings.length - 20} more (use --json for full output)\n`)
}

const args = process.argv.slice(2)
const [cmd, ...rest] = args

if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
  process.stdout.write(HELP)
  process.exit(0)
}
if (cmd === '-v' || cmd === '--version') {
  process.stdout.write(`${PKG.version}\n`)
  process.exit(0)
}
if (cmd === 'vision') {
  const { runVisionCli } = await import('../scripts/tacto-vision.mjs')
  process.exitCode = await runVisionCli(rest)
} else {
  const { positionals, flags } = parseFlags(rest, cmd)
  if (flags.help) { process.stdout.write(HELP); process.exit(0) }
  if (flags.version) { process.stdout.write(`${PKG.version}\n`); process.exit(0) }
  switch (cmd) {
    case 'mcp': {
      if (flags.origin !== undefined) process.env.TACTO_ORIGIN = resolveOrigin(flags.origin)
      await import('../scripts/mcp-server.mjs')
      break
    }
    case 'list': runList(flags); break
    case 'search': runSearch(positionals, flags); break
    case 'info': runInfo(positionals, flags); break
    case 'add': runAdd(positionals, flags); break
    case 'recipes': runRecipes(flags); break
    case 'recipe': runRecipe(positionals, flags); break
    case 'dna': runDna(positionals, flags); break
    case 'skill': runSkill(flags); break
    case 'audit': runAudit(positionals, flags); break
    default: fail(`Unknown command "${cmd}". Run "tacto --help" for usage.`)
  }
}
