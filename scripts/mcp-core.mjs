// Tacto Connect core: read-only MCP server (JSON-RPC 2.0) with zero external dependencies.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compileIntentToSpec, compileSpecToFiles, validateSpec } from './compiler-runtime.mjs'
import { auditCssAndMarkup } from './upgrade-runtime.mjs'
import { DEFAULT_ORIGIN, DNA_PRESETS, LAYOUT_RECIPES, SKINS, analyzeSpring, toAgentContext, toCssTokens, toDtcgJson, toTailwindTheme, validateDna } from './dna-runtime.mjs'
import { SLUG, fold, searchItems } from './catalog-search.mjs'

export const SERVER_INFO = { name: 'tacto-connect', version: '2.1.0' }
export const SUPPORTED_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const HEX = /^#[0-9a-f]{6}$/i
const ORIGINS = ['Tacto', 'Bencho', 'SmoothUI', 'Motion Primitives', 'Magic UI', 'Magic UI / Motion Primitives']
const COLOR_KEYS = ['bg', 'surface', 'panel', 'sunken', 'ink', 'muted', 'line', 'lineStrong', 'accent', 'accentText', 'accentInk', 'ok', 'bad']
const publicDir = new URL('../public/', import.meta.url)
const cache = new Map()

const readPublic = (relative) => {
  if (!cache.has(relative)) cache.set(relative, readFileSync(fileURLToPath(new URL(relative, publicDir)), 'utf8'))
  return cache.get(relative)
}
const readJson = (relative) => JSON.parse(readPublic(relative))
const catalog = () => readJson('r/catalog.json')
const presets = () => readJson('r/dna-presets.json')
const recipes = () => readJson('r/recipes.json').recipes ?? LAYOUT_RECIPES
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

class ToolInputError extends Error {}
const bad = (message) => { throw new ToolInputError(message) }

const str = (args, key, { required = false, max = 200, pattern, values } = {}) => {
  const v = args[key]
  if (v === undefined || v === null) { if (required) bad(`Missing required argument "${key}".`); return undefined }
  if (typeof v !== 'string') bad(`"${key}" must be a string.`)
  if (v.length > max) bad(`"${key}" exceeds ${max} characters.`)
  if (pattern && !pattern.test(v)) bad(`"${key}" has an invalid format.`)
  if (values && !values.includes(v)) bad(`"${key}" must be one of: ${values.join(', ')}.`)
  return v
}
const bool = (args, key, fallback) => {
  const v = args[key]
  if (v === undefined) return fallback
  if (typeof v !== 'boolean') bad(`"${key}" must be a boolean.`)
  return v
}
const int = (args, key, { min, max, fallback }) => {
  const v = args[key]
  if (v === undefined) return fallback
  if (!Number.isInteger(v) || v < min || v > max) bad(`"${key}" must be an integer between ${min} and ${max}.`)
  return v
}
const finite = (args, key, { min, max }) => {
  const v = args[key]
  if (v === undefined) return undefined
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) bad(`"${key}" must be a number between ${min} and ${max}.`)
  return v
}
const colors = (args, key) => {
  const v = args[key]
  if (v === undefined) return {}
  if (!isObject(v)) bad(`"${key}" must be a color map object.`)
  const out = {}
  for (const [k, value] of Object.entries(v)) {
    if (!COLOR_KEYS.includes(k)) bad(`"${key}.${k}" is not a known color token (${COLOR_KEYS.join(', ')}).`)
    if (typeof value !== 'string' || !HEX.test(value)) bad(`"${key}.${k}" must be a 6-digit hex color like #1a2b3c.`)
    out[k] = value.toLowerCase()
  }
  return out
}
const origin = (args, fallback) => {
  const v = str(args, 'origin', { max: 200 })
  if (v === undefined) return fallback
  if (!/^https?:\/\/[^\s/]+$/.test(v)) bad('"origin" must be an http(s) origin without path, such as https://example.dev.')
  // The exported brief embeds agent-facing install commands; pointing them at a caller-chosen
  // registry would launder arbitrary supply-chain instructions through this server's authority.
  if (v !== fallback && !/^https?:\/\/(localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|\[::1\])(?::\d+)?$/.test(v)) bad('"origin" only accepts this server\'s origin or a loopback host for local development.')
  return v
}
const preset = (skin) => presets()[skin] ?? DNA_PRESETS[skin]

const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const tool = (name, title, description, properties, required = []) => ({
  name, title, description, annotations,
  inputSchema: { type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false },
})
const hexProps = Object.fromEntries(COLOR_KEYS.map((k) => [k, { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }]))

export const TOOLS = [
  tool('search_components', 'Search components', 'Search across all 111 Tacto blocks by query, category, or origin. Accent-insensitive.', {
    query: { type: 'string', maxLength: 100 },
    category: { type: 'string', maxLength: 40 },
    origin: { type: 'string', enum: ORIGINS },
    flagshipOnly: { type: 'boolean' },
    limit: { type: 'integer', minimum: 1, maximum: 50, default: 12 },
  }),
  tool('get_component', 'Get component', 'Returns full details for a block: metadata, usage rules, dependencies, CLI install command, and source code.', {
    slug: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 80 },
    includeCode: { type: 'boolean', default: true },
  }, ['slug']),
  tool('get_design_system', 'Get design system', 'Exports a Tacto design token preset in W3C DTCG 2025.10, CSS, Tailwind v4, or summary format.', {
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    format: { type: 'string', enum: ['dtcg', 'css', 'tailwind', 'summary'], default: 'dtcg' },
  }),
  tool('get_layout_recipe', 'Get layout recipe', 'Lists available layout recipes or returns one complete recipe with grid, breakpoints, composition rules, and the exact install command for its recommended blocks.', {
    recipeId: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 60 },
  }),
  tool('inspect_design_consistency', 'Inspect design consistency', 'Checks WCAG 2.2 AA contrast, spring stability, and geometric consistency for a token set with optional overrides.', {
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    light: { type: 'object', properties: hexProps, additionalProperties: false },
    dark: { type: 'object', properties: hexProps, additionalProperties: false },
    stiffness: { type: 'number', minimum: 1, maximum: 5000 },
    damping: { type: 'number', minimum: 0.1, maximum: 500 },
    mass: { type: 'number', minimum: 0.05, maximum: 50 },
    radius: { type: 'number', minimum: 0, maximum: 200 },
    radiusSm: { type: 'number', minimum: 0, maximum: 200 },
  }),
  tool('export_design_context', 'Export design context', 'Generates a Markdown brief for a coding agent: tokens, spring, layout recipe, block constraints, and CLI command. Accepts explicit slugs, a recipeId (uses its recommended blocks), or both.', {
    slugs: { type: 'array', items: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 80 }, minItems: 1, maxItems: 12 },
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    recipeId: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 60 },
    origin: { type: 'string', maxLength: 200 },
  }),
  tool('compile_design_spec', 'Compile design spec', 'Compiles a natural-language intent into a validated TactoSpec v1 referencing real catalog blocks and optional files.', {
    prompt: { type: 'string', maxLength: 600 },
    name: { type: 'string', maxLength: 80 },
    archetype: { type: 'string', enum: ['dashboard', 'agent-console', 'landing', 'storefront'] },
    skin: { type: 'string', enum: SKINS },
    mode: { type: 'string', enum: ['light', 'dark', 'claro', 'oscuro'] },
    includeFiles: { type: 'boolean', default: false },
  }, ['prompt']),
  tool('validate_design_spec', 'Validate design spec', 'Validates a TactoSpec v1 for structure, real catalog blocks, WCAG contrast, and spring stability.', {
    spec: { type: 'object' },
  }, ['spec']),
  tool('audit_existing_css', 'Audit existing CSS and TSX', 'Statically audits CSS and TSX for hardcoded colors, radii drift, gradients, reduced motion, accessibility, and springs.', {
    css: { type: 'string', maxLength: 20000 },
    tsx: { type: 'string', maxLength: 20000 },
    skin: { type: 'string', enum: SKINS },
  }),
]

const catalogSlugs = () => new Set(catalog().items.map((i) => i.slug))
const findItem = (slug) => {
  if (!SLUG.test(slug)) bad('"slug" only allows lowercase letters, digits, and hyphens.')
  const item = catalog().items.find((i) => i.slug === slug)
  if (!item) bad(`No block exists with slug "${slug}".`)
  return item
}
const summarize = (i, base) => ({
  slug: i.slug, name: i.name, description: i.description, category: i.category, origin: i.origin, flagship: i.flagship,
  registryUrl: `${base}/r/${i.slug}.json`, pageUrl: `${base}/b/${i.slug}`,
})
const shared = (path) => path.startsWith('components/tacto/lib/') || ['components/tacto/blocks.css', 'components/tacto/LICENSES.txt', 'components/tacto/tokens.css', 'components/tacto/tacto-tokens.css'].includes(path)

const handlers = {
  search_components(args, ctx) {
    const query = fold(str(args, 'query', { max: 100 }) ?? '').trim()
    const category = str(args, 'category', { max: 40 })
    const from = str(args, 'origin', { values: ORIGINS })
    const flagshipOnly = bool(args, 'flagshipOnly', false)
    const limit = int(args, 'limit', { min: 1, max: 50, fallback: 12 })
    const words = query.split(/\s+/).filter(Boolean)
    const scored = searchItems(
      catalog().items.filter((i) => (!category || fold(i.category) === fold(category)) && (!from || i.origin === from) && (!flagshipOnly || i.flagship)),
      words,
    ).map(({ item, score }) => ({ i: item, score }))
    return json({ total: scored.length, results: scored.slice(0, limit).map(({ i }) => summarize(i, ctx.origin)) })
  },
  get_component(args, ctx) {
    const item = findItem(str(args, 'slug', { required: true, max: 80 }))
    const includeCode = bool(args, 'includeCode', true)
    const bundle = readJson(`r/${item.slug}.json`)
    // Embedded image bytes are install-time data, not reading material: they would add hundreds of
    // KB of base64 to the tool response. The registry bundle itself keeps them verbatim for installs.
    const readable = (content) => typeof content === 'string' ? content.replace(/data:image\/[^,\s"']+;base64,[A-Za-z0-9+/=]+/g, (m) => `${m.slice(0, m.indexOf(',') + 1)}<embedded image bytes — kept in the registry bundle>`) : content
    const files = bundle.files.map((f) => ({ path: f.target ?? f.path, type: f.type, shared: shared(f.target ?? f.path), ...(includeCode && !shared(f.target ?? f.path) ? { content: readable(f.content) } : {}) }))
    return json({
      ...summarize(item, ctx.origin), install: `npx shadcn@latest add ${ctx.origin}/r/${item.slug}.json`, license: item.license,
      dependencies: item.dependencies, controls: item.controls ?? [], sounds: item.sounds ?? [],
      use: item.use, avoid: item.avoid, motion: item.motion, a11y: item.a11y, ai: item.ai,
      note: 'Shared files (core and base styles) are installed by the CLI command and omitted from this response.', files,
    })
  },
  get_design_system(args) {
    const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
    const format = str(args, 'format', { values: ['dtcg', 'css', 'tailwind', 'summary'] }) ?? 'dtcg'
    const dna = preset(skin)
    if (format === 'css') return text(toCssTokens(dna))
    if (format === 'tailwind') return text(toTailwindTheme(dna))
    if (format === 'summary') {
      const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
      return text([`# ${dna.name}: ${dna.tagline}`, '', dna.personality, '',
        `Light: background ${dna.light.bg}, ink ${dna.light.ink}, accent ${dna.light.accent} (text ${dna.light.accentText}).`,
        `Dark: background ${dna.dark.bg}, ink ${dna.dark.ink}, accent ${dna.dark.accent} (text ${dna.dark.accentText}).`,
        `Spring ${dna.motion.preset}: stiffness ${dna.motion.stiffness}, damping ${dna.motion.damping}, mass ${dna.motion.mass}; settles in ${spring.settleMs} ms.`,
        `Radii ${dna.geometry.radius}/${dna.geometry.radiusSm} px, border ${dna.geometry.borderWidth} px, default mode: ${dna.defaultMode}.`,
        `Recommended blocks: ${dna.recommendedBlocks.join(', ')}.`].join('\n'))
    }
    return json(toDtcgJson(dna))
  },
  get_layout_recipe(args, ctx) {
    const id = str(args, 'recipeId', { max: 60, pattern: SLUG })
    const list = recipes()
    if (!id) return json({ total: list.length, recipes: list.map(({ id, name, summary, density, recommendedBlocks }) => ({ id, name, summary, density, recommendedBlocks })) })
    const recipe = list.find((r) => r.id === id)
    if (!recipe) bad(`Layout recipe "${id}" does not exist. Available: ${list.map((r) => r.id).join(', ')}.`)
    const install = `npx shadcn@latest add ${recipe.recommendedBlocks.map((slug) => `${ctx.origin}/r/${slug}.json`).join(' ')}`
    const requiresCore = recipe.recommendedBlocks.some((slug) => { const item = catalog().items.find((i) => i.slug === slug); return item !== undefined && !item.dir })
    return json({ ...recipe, install, requiresCore })
  },
  inspect_design_consistency(args) {
    const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
    const base = preset(skin)
    const dna = structuredClone(base)
    Object.assign(dna.light, colors(args, 'light'))
    Object.assign(dna.dark, colors(args, 'dark'))
    const k = finite(args, 'stiffness', { min: 1, max: 5000 }), c = finite(args, 'damping', { min: 0.1, max: 500 }), m = finite(args, 'mass', { min: 0.05, max: 50 })
    if (k !== undefined) dna.motion.stiffness = k
    if (c !== undefined) dna.motion.damping = c
    if (m !== undefined) dna.motion.mass = m
    if ([k, c, m].some((v) => v !== undefined)) dna.motion.preset = 'custom'
    const radius = finite(args, 'radius', { min: 0, max: 200 }), radiusSm = finite(args, 'radiusSm', { min: 0, max: 200 })
    if (radius !== undefined) dna.geometry.radius = radius
    if (radiusSm !== undefined) dna.geometry.radiusSm = radiusSm
    const { valid, summary, contrast, spring, issues } = validateDna(dna)
    return json({ skin, valid, summary, contrast, spring, issues })
  },
  export_design_context(args, ctx) {
    const slugsProvided = args.slugs !== undefined
    if (slugsProvided && (!Array.isArray(args.slugs) || args.slugs.length < 1 || args.slugs.length > 12)) bad('"slugs" must be an array of 1 to 12 slugs.')
    if (slugsProvided && args.slugs.some((s) => typeof s !== 'string')) bad('"slugs" only accepts strings.')
    const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
    const recipeId = str(args, 'recipeId', { max: 60, pattern: SLUG })
    if (!slugsProvided && !recipeId) bad('Provide "slugs" and/or "recipeId".')
    const recipe = recipeId ? recipes().find((r) => r.id === recipeId) : null
    if (recipeId && !recipe) bad(`Layout recipe "${recipeId}" does not exist. Available: ${recipes().map((r) => r.id).join(', ')}.`)
    const selected = slugsProvided ? args.slugs : recipe.recommendedBlocks
    const items = [...new Set(selected)].map(findItem)
    const base = origin(args, ctx.origin)
    return text(toAgentContext(preset(skin), { origin: base, recipeId, requiresCore: items.some((i) => !i.dir), blocks: items.map((i) => ({ slug: i.slug, name: i.name, use: i.use, avoid: i.avoid, a11y: i.a11y, ai: i.ai })) }))
  },
}

handlers.compile_design_spec = (args, ctx) => {
  const prompt = str(args, 'prompt', { required: true, max: 600 })
  const name = str(args, 'name', { max: 80 })
  const archetype = str(args, 'archetype', { values: ['dashboard', 'agent-console', 'landing', 'storefront'] })
  const skin = str(args, 'skin', { values: SKINS })
  const mode = str(args, 'mode', { values: ['light', 'dark', 'claro', 'oscuro'] })
  const includeFiles = bool(args, 'includeFiles', false)
  const spec = compileIntentToSpec({ prompt, name, archetype, skin, mode })
  const { items } = catalog()
  const validation = validateSpec(spec, new Set(items.map((i) => i.slug)))
  if (!includeFiles) return json({ spec, validation })
  const blockMeta = Object.fromEntries(items.map((i) => [i.slug, i]))
  const blocks = [...new Set(spec.pages[0].sections.filter((s) => s.visible).flatMap((s) => s.blocks))]
  for (const slug of blocks) {
    const item = blockMeta[slug]
    if (!item?.file || (item.origin !== 'Tacto' && (item.dir !== slug || !item.exportName))) bad(`Missing import metadata for "${slug}".`)
  }
  const install = `npx shadcn@latest add ${blocks.map((slug) => `${ctx.origin}/r/${slug}.json`).join(' ')}`
  const requiresCore = blocks.some((slug) => !blockMeta[slug]?.dir)
  return json({ spec, validation, files: compileSpecToFiles(spec, { origin: ctx.origin, blockMeta }), install, requiresCore })
}
handlers.validate_design_spec = (args) => {
  if (!isObject(args.spec)) bad('"spec" must be a TactoSpec object.')
  if (JSON.stringify(args.spec).length > 32000) bad('"spec" exceeds the 32 KB message limit.')
  try { return json(validateSpec(args.spec, catalogSlugs())) } catch { bad('Specification does not match the expected TactoSpec v1 schema.') }
}
handlers.audit_existing_css = (args) => {
  const css = str(args, 'css', { max: 20000 }) ?? ''
  const tsx = str(args, 'tsx', { max: 20000 }) ?? ''
  const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
  if (!css.trim() && !tsx.trim()) bad('Provide "css", "tsx", or both.')
  return json(auditCssAndMarkup({ css, tsx, skin }))
}

const text = (value) => ({ content: [{ type: 'text', text: value }] })
const json = (value) => text(JSON.stringify(value, null, 2))
const failure = (message) => ({ content: [{ type: 'text', text: message }], isError: true })

const RESOURCES = [
  { uri: 'tacto://catalog', name: 'Block catalog', description: 'Structured manifest of all 111 blocks.', mimeType: 'application/json', path: 'r/catalog.json' },
  { uri: 'tacto://recipes', name: 'Layout recipes', description: 'Five curated Tacto layout recipes.', mimeType: 'application/json', path: 'r/recipes.json' },
  { uri: 'tacto://llms', name: 'llms.txt index', description: 'Agent-readable catalog index.', mimeType: 'text/markdown', path: 'llms.txt' },
  { uri: 'tacto://skill', name: 'Tacto Agent Skill', description: 'Installable SKILL.md guide for coding agents using Tacto.', mimeType: 'text/markdown', path: 'skill.md' },
  ...SKINS.map((skin) => ({ uri: `tacto://dna/${skin}`, name: `Identity ${skin}`, description: `Design identity "${skin}" in W3C DTCG 2025.10.`, mimeType: 'application/json', skin })),
]

export const RESOURCE_TEMPLATES = [
  { uriTemplate: 'tacto://block/{slug}', name: 'Block bundle', description: 'Metadata, usage rules, CLI install command, and source code for any Tacto block.', mimeType: 'application/json' },
  { uriTemplate: 'tacto://dna/{skin}', name: 'Design identity', description: `W3C DTCG 2025.10 design tokens for one of: ${SKINS.join(', ')}.`, mimeType: 'application/json' },
]

export const PROMPTS = [
  {
    name: 'pick-block',
    title: 'Pick and install a Tacto block',
    description: 'Search the 111-block Tacto catalog, verify use/avoid and accessibility rules, and produce the exact install command.',
    arguments: [
      { name: 'need', description: 'UI interaction or component you need (e.g. "destructive hold confirmation", "AI prompt input").', required: true },
      { name: 'category', description: 'Optional category filter (Agents, Inputs, Feedback, Navigation, Data, Text, Backgrounds, Effects, Sections).', required: false },
    ],
  },
  {
    name: 'build-page',
    title: 'Plan and build a Tacto page',
    description: 'Compile a TactoSpec, choose a layout recipe, export design tokens, and assemble real Tacto blocks with FeelProvider.',
    arguments: [
      { name: 'prompt', description: 'What the screen or app should do.', required: true },
      { name: 'archetype', description: 'Optional archetype: dashboard, agent-console, landing, or storefront.', required: false },
      { name: 'skin', description: `Optional skin: ${SKINS.join(', ')}.`, required: false },
    ],
  },
  {
    name: 'audit-ui',
    title: 'Audit CSS & TSX against Tacto DNA',
    description: 'Run static CSS/TSX audit and WCAG 2.2 AA / spring physics validation against a Tacto skin.',
    arguments: [
      { name: 'skin', description: `Target skin (${SKINS.join(', ')}); defaults to tacto.`, required: false },
    ],
  },
]

function buildPrompt(name, args, ctx) {
  const safe = isObject(args) ? args : {}
  if (name === 'pick-block') {
    const need = str(safe, 'need', { required: true, max: 300 })
    const category = str(safe, 'category', { max: 40 })
    return {
      description: 'Search Tacto blocks, check usage rules, and install the best match.',
      messages: [{
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Find the best Tacto block for: ${need}.`,
            category ? `Filter by category: ${category}.` : '',
            '1. Call `search_components` to shortlist candidates.',
            '2. Call `get_component` on the top match and verify `use`, `avoid`, `motion`, and `a11y`.',
            `3. Provide the exact \`npx shadcn@latest add ${ctx.origin}/r/<slug>.json\` command and confirm whether <FeelProvider> + blocks.css are needed.`,
          ].filter(Boolean).join('\n'),
        },
      }],
    }
  }
  if (name === 'build-page') {
    const promptText = str(safe, 'prompt', { required: true, max: 600 })
    const archetype = str(safe, 'archetype', { values: ['dashboard', 'agent-console', 'landing', 'storefront'] })
    const skin = str(safe, 'skin', { values: SKINS })
    return {
      description: 'Compile a TactoSpec and assemble a page with verified blocks and tokens.',
      messages: [{
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Build a React screen using Tacto for: ${promptText}.`,
            archetype ? `Use archetype "${archetype}".` : '',
            skin ? `Use skin "${skin}".` : '',
            '1. Call `compile_design_spec` (with `includeFiles: true` if scaffolding).',
            '2. Call `get_layout_recipe` for the chosen recipe and `export_design_context` for the selected block slugs.',
            '3. Install the blocks via `npx shadcn@latest add`, wrap the app once in `<FeelProvider>`, keep CSS theme variables, and respect `prefers-reduced-motion`.',
          ].filter(Boolean).join('\n'),
        },
      }],
    }
  }
  if (name === 'audit-ui') {
    const skin = str(safe, 'skin', { values: SKINS }) ?? 'tacto'
    return {
      description: 'Audit existing CSS and TSX for Tacto DNA consistency and WCAG 2.2 AA compliance.',
      messages: [{
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Audit my UI styles and components against the "${skin}" Tacto skin.`,
            '1. Call `audit_existing_css` with the relevant CSS and TSX snippets.',
            '2. Call `inspect_design_consistency` for any custom color, radius, or spring overrides.',
            '3. Replace hardcoded hex colors with Tacto CSS variables, remove custom conflicting springs, and ensure `prefers-reduced-motion` is respected.',
          ].join('\n'),
        },
      }],
    }
  }
  return null
}

const rpcError = (id, code, message, data) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } })
const result = (id, value) => ({ jsonrpc: '2.0', id, result: value })

export async function handleMcpMessage(msg, options = {}) {
  if (!isObject(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return rpcError(isObject(msg) ? msg.id : null, -32600, 'Invalid JSON-RPC request.')
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined
  if (!hasId) return null
  const { id, method } = msg
  if (typeof id !== 'string' && typeof id !== 'number') return rpcError(null, -32600, 'Request id must be a string or number.')
  const params = isObject(msg.params) ? msg.params : {}
  const ctx = { origin: (options.origin ?? catalog().homepage ?? DEFAULT_ORIGIN).replace(/\/$/, '') }
  try {
    switch (method) {
      case 'initialize': {
        const asked = params.protocolVersion
        return result(id, {
          protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
          capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false }, prompts: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions: 'Tacto Connect: catalog of 111 MIT React blocks, W3C DTCG design tokens, layout recipes, and agent skill. All tools are read-only.',
        })
      }
      case 'ping': return result(id, {})
      case 'tools/list': return result(id, { tools: TOOLS })
      case 'tools/call': {
        if (typeof params.name !== 'string') return rpcError(id, -32602, 'Missing tool name.')
        const handler = Object.hasOwn(handlers, params.name) ? handlers[params.name] : undefined
        if (!handler) return rpcError(id, -32602, `Unknown tool: ${params.name}.`)
        const args = params.arguments === undefined ? {} : params.arguments
        if (!isObject(args)) return result(id, failure('Tool arguments must be an object.'))
        const known = TOOLS.find((t) => t.name === params.name).inputSchema.properties
        const extra = Object.keys(args).find((k) => !Object.hasOwn(known, k))
        if (extra) return result(id, failure(`Unknown argument: "${extra}".`))
        try { return result(id, handler(args, ctx)) } catch (error) {
          if (error instanceof ToolInputError) return result(id, failure(error.message))
          return result(id, failure('Could not complete tool call.'))
        }
      }
      case 'resources/list': return result(id, { resources: RESOURCES.map(({ uri, name, description, mimeType }) => ({ uri, name, description, mimeType })) })
      case 'resources/templates/list': return result(id, { resourceTemplates: RESOURCE_TEMPLATES })
      case 'resources/read': {
        if (typeof params.uri !== 'string') return rpcError(id, -32002, 'Resource not found.', { uri: params.uri })
        const resource = RESOURCES.find((r) => r.uri === params.uri)
        if (resource) {
          const body = resource.skin ? JSON.stringify(toDtcgJson(preset(resource.skin)), null, 2) : readPublic(resource.path)
          return result(id, { contents: [{ uri: resource.uri, mimeType: resource.mimeType, text: body }] })
        }
        const blockMatch = params.uri.match(/^tacto:\/\/block\/([a-z0-9-]+)$/)
        if (blockMatch) {
          try {
            const payload = handlers.get_component({ slug: blockMatch[1], includeCode: true }, ctx)
            return result(id, { contents: [{ uri: params.uri, mimeType: 'application/json', text: payload.content[0].text }] })
          } catch {
            return rpcError(id, -32002, 'Resource not found.', { uri: params.uri })
          }
        }
        return rpcError(id, -32002, 'Resource not found.', { uri: params.uri })
      }
      case 'prompts/list': return result(id, { prompts: PROMPTS })
      case 'prompts/get': {
        if (typeof params.name !== 'string') return rpcError(id, -32602, 'Missing prompt name.')
        try {
          const prompt = buildPrompt(params.name, params.arguments, ctx)
          if (!prompt) return rpcError(id, -32602, `Unknown prompt: ${params.name}.`)
          return result(id, prompt)
        } catch (error) {
          if (error instanceof ToolInputError) return rpcError(id, -32602, error.message)
          return rpcError(id, -32603, 'Could not build prompt.')
        }
      }
      default: return rpcError(id, -32601, `Method not found: ${method}.`)
    }
  } catch {
    return rpcError(id, -32603, 'Internal server error.')
  }
}
