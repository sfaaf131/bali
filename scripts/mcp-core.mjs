// Núcleo de Tacto Connect: servidor MCP de solo lectura (JSON-RPC 2.0) sin dependencias externas.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compileIntentToSpec, compileSpecToFiles, validateSpec } from './compiler-runtime.mjs'
import { auditCssAndMarkup } from './upgrade-runtime.mjs'
import { DNA_PRESETS, LAYOUT_RECIPES, analyzeSpring, toAgentContext, toCssTokens, toDtcgJson, toTailwindTheme, validateDna } from './dna-runtime.mjs'

export const SERVER_INFO = { name: 'tacto-connect', version: '2.0.0-rc.1' }
const SUPPORTED_VERSIONS = ['2025-11-25', '2025-03-26', '2024-11-05']
const SLUG = /^[a-z0-9-]+$/
const HEX = /^#[0-9a-f]{6}$/i
const SKINS = ['tacto', 'cobalto', 'bosque', 'chicle', 'lima']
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
const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

class ToolInputError extends Error {}
const bad = (message) => { throw new ToolInputError(message) }

const str = (args, key, { required = false, max = 200, pattern, values } = {}) => {
  const v = args[key]
  if (v === undefined || v === null) { if (required) bad(`Falta el argumento obligatorio «${key}».`); return undefined }
  if (typeof v !== 'string') bad(`«${key}» debe ser una cadena de texto.`)
  if (v.length > max) bad(`«${key}» supera los ${max} caracteres.`)
  if (pattern && !pattern.test(v)) bad(`«${key}» no tiene un formato válido.`)
  if (values && !values.includes(v)) bad(`«${key}» debe ser uno de: ${values.join(', ')}.`)
  return v
}
const bool = (args, key, fallback) => {
  const v = args[key]
  if (v === undefined) return fallback
  if (typeof v !== 'boolean') bad(`«${key}» debe ser booleano.`)
  return v
}
const int = (args, key, { min, max, fallback }) => {
  const v = args[key]
  if (v === undefined) return fallback
  if (!Number.isInteger(v) || v < min || v > max) bad(`«${key}» debe ser un entero entre ${min} y ${max}.`)
  return v
}
const finite = (args, key, { min, max }) => {
  const v = args[key]
  if (v === undefined) return undefined
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) bad(`«${key}» debe ser un número entre ${min} y ${max}.`)
  return v
}
const colors = (args, key) => {
  const v = args[key]
  if (v === undefined) return {}
  if (!isObject(v)) bad(`«${key}» debe ser un objeto de colores.`)
  const out = {}
  for (const [k, value] of Object.entries(v)) {
    if (!COLOR_KEYS.includes(k)) bad(`«${key}.${k}» no es un color conocido (${COLOR_KEYS.join(', ')}).`)
    if (typeof value !== 'string' || !HEX.test(value)) bad(`«${key}.${k}» debe ser un color hexadecimal de 6 dígitos, como #1a2b3c.`)
    out[k] = value.toLowerCase()
  }
  return out
}
const origin = (args, fallback) => {
  const v = str(args, 'origin', { max: 200 })
  if (v === undefined) return fallback
  if (!/^https?:\/\/[^\s/]+$/.test(v)) bad('«origin» debe ser un origen http(s) sin ruta, como https://ejemplo.dev.')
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
  tool('search_components', 'Buscar componentes', 'Busca entre los 116 bloques de Tacto por texto, categoría u origen. La búsqueda ignora acentos.', {
    query: { type: 'string', maxLength: 100 },
    category: { type: 'string', maxLength: 40 },
    origin: { type: 'string', enum: ['Tacto', 'Bencho'] },
    flagshipOnly: { type: 'boolean' },
    limit: { type: 'integer', minimum: 1, maximum: 50, default: 12 },
  }),
  tool('get_component', 'Obtener componente', 'Devuelve la ficha completa de un bloque: metadatos, reglas de uso, dependencias, comando de instalación y su código.', {
    slug: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 80 },
    includeCode: { type: 'boolean', default: true },
  }, ['slug']),
  tool('get_design_system', 'Obtener sistema de diseño', 'Devuelve la identidad de diseño de una piel en W3C DTCG 2025.10, CSS, Tailwind v4 o resumen.', {
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    format: { type: 'string', enum: ['dtcg', 'css', 'tailwind', 'summary'], default: 'dtcg' },
  }),
  tool('get_layout_recipe', 'Obtener receta de disposición', 'Lista las recetas de disposición o devuelve una completa con rejilla, puntos de ruptura y reglas.', {
    recipeId: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 60 },
  }),
  tool('inspect_design_consistency', 'Revisar consistencia de diseño', 'Calcula contraste WCAG 2.2 AA, estabilidad del resorte y coherencia geométrica de una identidad, con cambios opcionales.', {
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    light: { type: 'object', properties: hexProps, additionalProperties: false },
    dark: { type: 'object', properties: hexProps, additionalProperties: false },
    stiffness: { type: 'number', minimum: 1, maximum: 5000 },
    damping: { type: 'number', minimum: 0.1, maximum: 500 },
    mass: { type: 'number', minimum: 0.05, maximum: 50 },
    radius: { type: 'number', minimum: 0, maximum: 200 },
    radiusSm: { type: 'number', minimum: 0, maximum: 200 },
  }),
  tool('export_design_context', 'Exportar contexto de diseño', 'Genera un resumen en Markdown para un agente: tokens, resorte, receta, restricciones de cada bloque y el comando de instalación.', {
    slugs: { type: 'array', items: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 80 }, minItems: 1, maxItems: 12 },
    skin: { type: 'string', enum: SKINS, default: 'tacto' },
    recipeId: { type: 'string', pattern: '^[a-z0-9-]+$', maxLength: 60 },
    origin: { type: 'string', maxLength: 200 },
  }, ['slugs']),
  tool('compile_design_spec', 'Compilar especificación de diseño', 'Convierte una intención en una especificación TactoSpec v1 con bloques reales, la valida y, si se pide, genera los archivos.', {
    prompt: { type: 'string', maxLength: 600 },
    name: { type: 'string', maxLength: 80 },
    archetype: { type: 'string', enum: ['dashboard', 'agent-console', 'landing', 'storefront'] },
    skin: { type: 'string', enum: SKINS },
    mode: { type: 'string', enum: ['claro', 'oscuro'] },
    includeFiles: { type: 'boolean', default: false },
  }, ['prompt']),
  tool('validate_design_spec', 'Validar especificación de diseño', 'Valida una TactoSpec v1: estructura, bloques reales del catálogo, contraste y resorte.', {
    spec: { type: 'object' },
  }, ['spec']),
  tool('audit_existing_css', 'Auditar CSS y TSX existentes', 'Analiza de forma estática CSS y TSX: colores a mano, radios, degradados, movimiento reducido, accesibilidad y resortes.', {
    css: { type: 'string', maxLength: 20000 },
    tsx: { type: 'string', maxLength: 20000 },
    skin: { type: 'string', enum: SKINS },
  }),
]

const catalogSlugs = () => new Set(catalog().items.map((i) => i.slug))
const findItem = (slug) => {
  if (!SLUG.test(slug)) bad('«slug» solo admite letras minúsculas, números y guiones.')
  const item = catalog().items.find((i) => i.slug === slug)
  if (!item) bad(`No existe ningún bloque con el slug «${slug}».`)
  return item
}
const summarize = (i, base) => ({
  slug: i.slug, name: i.name, description: i.description, category: i.category, origin: i.origin, flagship: i.flagship,
  registryUrl: `${base}/r/${i.slug}.json`, pageUrl: `${base}/b/${i.slug}`,
})
const shared = (path) => path.startsWith('src/lib/') || path === 'src/blocks/blocks.css' || path === 'src/vendor/bencho/LICENSE' || path === 'src/vendor/bencho/bencho-tokens.css'

const handlers = {
  search_components(args, ctx) {
    const query = fold(str(args, 'query', { max: 100 }) ?? '').trim()
    const category = str(args, 'category', { max: 40 })
    const from = str(args, 'origin', { values: ['Tacto', 'Bencho'] })
    const flagshipOnly = bool(args, 'flagshipOnly', false)
    const limit = int(args, 'limit', { min: 1, max: 50, fallback: 12 })
    const words = query.split(/\s+/).filter(Boolean)
    const scored = catalog().items.filter((i) => (!category || fold(i.category) === fold(category)) && (!from || i.origin === from) && (!flagshipOnly || i.flagship)).map((i) => {
      const hay = fold(`${i.name} ${i.slug} ${i.description} ${i.category} ${i.origin}`)
      if (!words.every((w) => hay.includes(w))) return null
      const title = fold(`${i.name} ${i.slug}`)
      return { i, score: words.reduce((n, w) => n + (title.includes(w) ? 2 : 1), 0) + (i.flagship ? 0.5 : 0) }
    }).filter(Boolean).sort((a, b) => b.score - a.score)
    return json({ total: scored.length, results: scored.slice(0, limit).map(({ i }) => summarize(i, ctx.origin)) })
  },
  get_component(args, ctx) {
    const item = findItem(str(args, 'slug', { required: true, max: 80 }))
    const includeCode = bool(args, 'includeCode', true)
    const bundle = readJson(`r/${item.slug}.json`)
    const files = bundle.files.map((f) => ({ path: f.target ?? f.path, type: f.type, shared: shared(f.target ?? f.path), ...(includeCode && !shared(f.target ?? f.path) ? { content: f.content } : {}) }))
    return json({
      ...summarize(item, ctx.origin), install: `npx shadcn@latest add ${ctx.origin}/r/${item.slug}.json`, license: item.license,
      dependencies: item.dependencies, controls: item.controls ?? [], sounds: item.sounds ?? [],
      use: item.use, avoid: item.avoid, motion: item.motion, a11y: item.a11y, ai: item.ai,
      note: 'Los archivos compartidos (núcleo y estilos) se instalan con el comando y no se incluyen en la respuesta.', files,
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
        `Claro: fondo ${dna.light.bg}, tinta ${dna.light.ink}, acento ${dna.light.accent} (texto ${dna.light.accentText}).`,
        `Oscuro: fondo ${dna.dark.bg}, tinta ${dna.dark.ink}, acento ${dna.dark.accent} (texto ${dna.dark.accentText}).`,
        `Resorte ${dna.motion.preset}: rigidez ${dna.motion.stiffness}, amortiguación ${dna.motion.damping}, masa ${dna.motion.mass}; se asienta en ${spring.settleMs} ms.`,
        `Radios ${dna.geometry.radius}/${dna.geometry.radiusSm} px, borde de ${dna.geometry.borderWidth} px, tema por defecto: ${dna.defaultMode}.`,
        `Bloques recomendados: ${dna.recommendedBlocks.join(', ')}.`].join('\n'))
    }
    return json(toDtcgJson(dna))
  },
  get_layout_recipe(args) {
    const id = str(args, 'recipeId', { max: 60, pattern: SLUG })
    const list = recipes()
    if (!id) return json({ total: list.length, recipes: list.map(({ id, name, summary, density, recommendedBlocks }) => ({ id, name, summary, density, recommendedBlocks })) })
    const recipe = list.find((r) => r.id === id)
    if (!recipe) bad(`No existe la receta «${id}». Disponibles: ${list.map((r) => r.id).join(', ')}.`)
    return json(recipe)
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
    if ([k, c, m].some((v) => v !== undefined)) dna.motion.preset = 'personalizado'
    const radius = finite(args, 'radius', { min: 0, max: 200 }), radiusSm = finite(args, 'radiusSm', { min: 0, max: 200 })
    if (radius !== undefined) dna.geometry.radius = radius
    if (radiusSm !== undefined) dna.geometry.radiusSm = radiusSm
    const { valid, summary, contrast, spring, issues } = validateDna(dna)
    return json({ skin, valid, summary, contrast, spring, issues })
  },
  export_design_context(args, ctx) {
    const slugs = args.slugs
    if (!Array.isArray(slugs) || slugs.length < 1 || slugs.length > 12) bad('«slugs» debe ser una lista de 1 a 12 slugs.')
    if (slugs.some((s) => typeof s !== 'string')) bad('«slugs» solo admite cadenas de texto.')
    const items = [...new Set(slugs)].map(findItem)
    const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
    const recipeId = str(args, 'recipeId', { max: 60, pattern: SLUG })
    if (recipeId && !recipes().some((r) => r.id === recipeId)) bad(`No existe la receta «${recipeId}».`)
    const base = origin(args, ctx.origin)
    return text(toAgentContext(preset(skin), { origin: base, recipeId, blocks: items.map((i) => ({ slug: i.slug, name: i.name, use: i.use, avoid: i.avoid, a11y: i.a11y, ai: i.ai })) }))
  },
}

handlers.compile_design_spec = (args, ctx) => {
  const prompt = str(args, 'prompt', { required: true, max: 600 })
  const name = str(args, 'name', { max: 80 })
  const archetype = str(args, 'archetype', { values: ['dashboard', 'agent-console', 'landing', 'storefront'] })
  const skin = str(args, 'skin', { values: SKINS })
  const mode = str(args, 'mode', { values: ['claro', 'oscuro'] })
  const includeFiles = bool(args, 'includeFiles', false)
  const spec = compileIntentToSpec({ prompt, name, archetype, skin, mode })
  const validation = validateSpec(spec, catalogSlugs())
  return json({ spec, validation, ...(includeFiles ? { files: compileSpecToFiles(spec, { origin: ctx.origin }) } : {}) })
}
handlers.validate_design_spec = (args) => {
  if (!isObject(args.spec)) bad('«spec» debe ser un objeto TactoSpec.')
  if (JSON.stringify(args.spec).length > 60000) bad('«spec» supera los 60 000 caracteres.')
  try { return json(validateSpec(args.spec, catalogSlugs())) } catch { bad('La especificación no tiene la estructura esperada de TactoSpec v1.') }
}
handlers.audit_existing_css = (args) => {
  const css = str(args, 'css', { max: 20000 }) ?? ''
  const tsx = str(args, 'tsx', { max: 20000 }) ?? ''
  const skin = str(args, 'skin', { values: SKINS }) ?? 'tacto'
  if (!css.trim() && !tsx.trim()) bad('Indica «css», «tsx» o ambos.')
  return json(auditCssAndMarkup({ css, tsx, skin }))
}

const text = (value) => ({ content: [{ type: 'text', text: value }] })
const json = (value) => text(JSON.stringify(value, null, 2))
const failure = (message) => ({ content: [{ type: 'text', text: message }], isError: true })

const RESOURCES = [
  { uri: 'tacto://catalog', name: 'Catálogo de bloques', description: 'Manifiesto estructurado de los 116 bloques.', mimeType: 'application/json', path: 'r/catalog.json' },
  { uri: 'tacto://recipes', name: 'Recetas de disposición', description: 'Las cinco recetas de disposición de Tacto.', mimeType: 'application/json', path: 'r/recipes.json' },
  { uri: 'tacto://llms', name: 'Índice llms.txt', description: 'Índice legible del sitio para agentes.', mimeType: 'text/markdown', path: 'llms.txt' },
  ...SKINS.map((skin) => ({ uri: `tacto://dna/${skin}`, name: `Identidad ${skin}`, description: `Identidad de diseño «${skin}» en W3C DTCG 2025.10.`, mimeType: 'application/json', skin })),
]

const rpcError = (id, code, message, data) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } })
const result = (id, value) => ({ jsonrpc: '2.0', id, result: value })

export async function handleMcpMessage(msg, options = {}) {
  if (!isObject(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return rpcError(isObject(msg) ? msg.id : null, -32600, 'Solicitud JSON-RPC no válida.')
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined
  if (!hasId) return null
  const { id, method } = msg
  if (typeof id !== 'string' && typeof id !== 'number') return rpcError(null, -32600, 'El id debe ser una cadena o un número.')
  const params = isObject(msg.params) ? msg.params : {}
  const ctx = { origin: (options.origin ?? catalog().homepage ?? 'https://bali-six-ebon.vercel.app').replace(/\/$/, '') }
  try {
    switch (method) {
      case 'initialize': {
        const asked = params.protocolVersion
        return result(id, {
          protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
          capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions: 'Tacto Connect: catálogo de 116 bloques React, identidad de diseño en W3C DTCG y recetas de disposición. Todas las herramientas son de solo lectura.',
        })
      }
      case 'ping': return result(id, {})
      case 'tools/list': return result(id, { tools: TOOLS })
      case 'tools/call': {
        if (typeof params.name !== 'string') return rpcError(id, -32602, 'Falta el nombre de la herramienta.')
        const handler = Object.hasOwn(handlers, params.name) ? handlers[params.name] : undefined
        if (!handler) return rpcError(id, -32602, `Herramienta desconocida: ${params.name}.`)
        const args = params.arguments === undefined ? {} : params.arguments
        if (!isObject(args)) return result(id, failure('Los argumentos deben ser un objeto.'))
        const known = TOOLS.find((t) => t.name === params.name).inputSchema.properties
        const extra = Object.keys(args).find((k) => !Object.hasOwn(known, k))
        if (extra) return result(id, failure(`Argumento desconocido: «${extra}».`))
        try { return result(id, handler(args, ctx)) } catch (error) {
          if (error instanceof ToolInputError) return result(id, failure(error.message))
          return result(id, failure('No se pudo completar la herramienta.'))
        }
      }
      case 'resources/list': return result(id, { resources: RESOURCES.map(({ uri, name, description, mimeType }) => ({ uri, name, description, mimeType })) })
      case 'resources/read': {
        const resource = typeof params.uri === 'string' ? RESOURCES.find((r) => r.uri === params.uri) : undefined
        if (!resource) return rpcError(id, -32002, 'Recurso no encontrado.', { uri: params.uri })
        const body = resource.skin ? JSON.stringify(toDtcgJson(preset(resource.skin)), null, 2) : readPublic(resource.path)
        return result(id, { contents: [{ uri: resource.uri, mimeType: resource.mimeType, text: body }] })
      }
      default: return rpcError(id, -32601, `Método no encontrado: ${method}.`)
    }
  } catch {
    return rpcError(id, -32603, 'Error interno del servidor.')
  }
}
