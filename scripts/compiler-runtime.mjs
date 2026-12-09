// Generado por scripts/build-registry.mjs a partir de src/platform/compiler.ts. No lo edites.
// Compilador de diseño de Tacto: intención -> especificación versionada (IR) -> archivos reales. Módulo puro y determinista.
import { DNA_PRESETS, parseDnaOverride, toAgentContext, toCssTokens, toDtcgJson, validateDna } from './dna-runtime.mjs'
                                                                      

                                                                                   
                                                                                                                                               
                                                                                                                                                                    
                                                                                                       
                         
                        
            
              
                
                         
                  
                
                   
                                                                                                                              
                   
                  
 

const fold = (s        ) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const slugify = (s        ) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proyecto'
const pascal = (slug        ) => slug.split('-').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('')

const KEYWORDS                                                     = {
  dashboard: ['fintech', 'dashboard', 'metricas', 'analitica', 'analytics', 'panel', 'kpi', 'reporte'],
  'agent-console': ['agente', 'agent', 'ia', 'ai', 'chat', 'codigo', 'code', 'diff', 'copilot'],
  storefront: ['tienda', 'ecommerce', 'store', 'shop', 'producto', 'catalogo', 'pago', 'checkout'],
}
const ORDER = ['dashboard', 'agent-console', 'storefront']         

export function inferArchetype(prompt        )               {
  const tokens = fold(prompt).split(/[^a-z0-9]+/).filter(Boolean)
  let best               = 'landing'
  let top = 0
  for (const kind of ORDER) {
    const score = tokens.filter((t) => KEYWORDS[kind].some((k) => t === k || (k.length >= 5 && t.startsWith(k)))).length
    if (score > top) { top = score; best = kind }
  }
  return best
}

const DEFAULT_BLOCKS                                = {
  'hero-split': ['context-meter', 'huddle'],
  'kpi-strip': ['kpi-card', 'bar-chart'],
  'workspace-split': ['line-chart', 'stacked-bars'],
  'diff-review': ['diff-view', 'tool-approval'],
  'component-grid': ['card-swap', 'wake-slider', 'asset-swap'],
  'control-deck': ['wake-slider', 'elastic-slider'],
  'settings-panel': ['spring-switch', 'hold-button'],
}
const DEFAULT_TITLES                              = {
  'hero-split': 'Instrumento principal', 'kpi-strip': 'Pulso del negocio', 'workspace-split': 'Espacio de trabajo', 'diff-review': 'Revisión de cambios',
  'component-grid': 'Especímenes', 'control-deck': 'Controles de precisión', 'settings-panel': 'Preferencias',
}

                                                                                                                        
const PLANS                                                                                                                  = {
  dashboard: {
    recipeId: 'telemetry-dashboard', skin: 'cobalto', headline: (n) => `${n}: tus métricas en tiempo real`,
    sections: [
      { kind: 'kpi-strip', title: 'Pulso del negocio', subtitle: 'Las cifras que importan, con números tabulares y una lectura por tarjeta.', columns: 2, blocks: ['kpi-card', 'bar-chart'], badge: 'En vivo' },
      { kind: 'workspace-split', title: 'Tendencias y reparto', subtitle: 'Series y composición para entender qué cambió y por qué.', columns: 2, blocks: ['line-chart', 'stacked-bars'] },
      { kind: 'control-deck', title: 'Controles de precisión', subtitle: 'Ajusta umbrales y rangos con una respuesta física inmediata.', columns: 2, blocks: ['wake-slider', 'elastic-slider'] },
      { kind: 'settings-panel', title: 'Preferencias', subtitle: 'Opciones del panel y acciones que piden confirmación.', columns: 2, blocks: ['spring-switch', 'hold-button'] },
    ],
  },
  'agent-console': {
    recipeId: 'agent-console', skin: 'lima', headline: (n) => `${n}: consola de agente`,
    sections: [
      { kind: 'hero-split', title: 'Sesión del agente', subtitle: 'Estado vivo y entrada de instrucciones en un mismo lugar.', columns: 2, blocks: ['huddle', 'prompt-box'], badge: 'Sesión' },
      { kind: 'diff-review', title: 'Revisión y aprobación', subtitle: 'Cada comando y cada cambio se aprueban antes de aplicarse.', columns: 2, blocks: ['diff-view', 'tool-approval'] },
      { kind: 'workspace-split', title: 'Pasos y terminal', subtitle: 'El plan del agente junto a la salida real de los comandos.', columns: 2, blocks: ['agent-steps', 'terminal'] },
    ],
  },
  landing: {
    recipeId: 'instrument-hero', skin: 'tacto', headline: (n) => `${n}: interfaces que se sienten al tacto`,
    sections: [
      { kind: 'hero-split', title: 'Pruébalo ahora', subtitle: 'Un instrumento real, arrastrable, en lugar de una captura.', columns: 2, blocks: ['huddle', 'context-meter'], badge: 'Interactivo' },
      { kind: 'component-grid', title: 'Gestos y física', subtitle: 'Menús, mazos e imanes que responden al gesto con el mismo resorte.', columns: 3, blocks: ['card-swap', 'wake-slider', 'asset-swap'] },
      { kind: 'control-deck', title: 'Afínalo a tu gusto', subtitle: 'Controles con peso y confirmaciones que se sienten.', columns: 2, blocks: ['elastic-slider', 'hold-button'] },
    ],
  },
  storefront: {
    recipeId: 'specimen-catalog', skin: 'tacto', headline: (n) => `${n}: tienda con tacto`,
    sections: [
      { kind: 'hero-split', title: 'Producto destacado', subtitle: 'Explora el producto con gestos y ajusta lo que importa.', columns: 2, blocks: ['card-swap', 'huddle'], badge: 'Nuevo' },
      { kind: 'component-grid', title: 'Elige a tu medida', subtitle: 'Valoraciones, rangos y confirmaciones claras.', columns: 3, blocks: ['rating', 'range-slider', 'hold-button'] },
      { kind: 'settings-panel', title: 'Pago y preferencias', subtitle: 'Opciones de envío y un pago con progreso visible.', columns: 2, blocks: ['spring-switch', 'progress-button'] },
    ],
  },
}

const CONNECTORS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'con', 'para', 'en', 'por', 'a'])
const nameFromPrompt = (prompt        ) => {
  const words = prompt.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).slice(0, 3)
  return words.length ? words.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : CONNECTORS.has(fold(w)) ? w.toLowerCase() : w)).join(' ') : 'Proyecto Tacto'
}

export function compileIntentToSpec(input                                                                                                                                                                             )            {
  const prompt = (input.prompt ?? '').trim().slice(0, 600)
  const archetype = input.archetype ?? inferArchetype(prompt)
  const plan = PLANS[archetype]
  const name = (input.name?.trim() || nameFromPrompt(prompt)).slice(0, 60)
  const skin = input.skin ?? plan.skin
  const dna = parseDnaOverride({ base: skin, name, defaultMode: input.mode ?? DNA_PRESETS[skin].defaultMode, geometry: input.density ? { density: input.density } : undefined })
  const sections                = plan.sections.map((s, i) => ({ id: `${s.kind}-${i + 1}`, kind: s.kind, title: s.title, subtitle: s.subtitle, columns: s.columns, blocks: [...s.blocks], visible: true, ...(s.badge ? { badge: s.badge } : {}) }))
  return {
    schemaVersion: '1.0.0', id: slugify(name), name, prompt, archetype, recipeId: plan.recipeId, dna,
    pages: [{ id: 'home', path: '/', title: name, h1: plan.headline(name), sections }],
    constraints: { maxSectionsPerPage: 6, requireSingleH1: true, targetA11y: 'WCAG 2.2 AA', zeroExternalFonts: true },
    createdAt: input.createdAt ?? new Date().toISOString(), revision: 1,
  }
}

                       
                                                      
                                                                                                                                                                                                                                                                                                                  
                                                                                                                                             
                                                                          
                                                                               
                                               

const isNum = (v         )              => typeof v === 'number' && Number.isFinite(v)

function patchDna(dna           , patch                                       )            {
  const skinChanged = patch.skin !== undefined && patch.skin !== dna.skin
  const defaultMode = patch.defaultMode ?? (skinChanged ? DNA_PRESETS[patch.skin           ].defaultMode : dna.defaultMode)
  const target = patch.mode ?? defaultMode
  const colorPatch = { accent: patch.accent, accentText: patch.accentText, muted: patch.muted, bg: patch.bg }
  const edits = Object.fromEntries(Object.entries(colorPatch).filter(([, v]) => v !== undefined))
  const carry = (mode                    ) => ({ ...(skinChanged ? {} : dna[mode === 'claro' ? 'light' : 'dark']), ...(target === mode ? edits : {}) })
  const tuned = [patch.stiffness, patch.damping, patch.mass].some(isNum)
  const radius = isNum(patch.radius) ? patch.radius : dna.geometry.radius
  return parseDnaOverride({
    base: patch.skin ?? dna.skin, name: dna.name, tagline: skinChanged ? undefined : dna.tagline, personality: skinChanged ? undefined : dna.personality, defaultMode,
    light: carry('claro'), dark: carry('oscuro'), typography: skinChanged ? undefined : dna.typography,
    geometry: { ...dna.geometry, radius, radiusSm: isNum(patch.radius) ? Math.max(4, Math.round(patch.radius * 0.57)) : dna.geometry.radiusSm, borderWidth: isNum(patch.borderWidth) ? patch.borderWidth : dna.geometry.borderWidth, density: patch.density ?? dna.geometry.density },
    motion: skinChanged && !tuned ? undefined : { preset: tuned ? 'personalizado' : dna.motion.preset, stiffness: isNum(patch.stiffness) ? patch.stiffness : dna.motion.stiffness, damping: isNum(patch.damping) ? patch.damping : dna.motion.damping, mass: isNum(patch.mass) ? patch.mass : dna.motion.mass },
    audio: dna.audio, recommendedBlocks: dna.recommendedBlocks,
  })
}

export function applySpecPatch(spec           , patch           )            {
  const next = structuredClone(spec)
  next.revision = spec.revision + 1
  const page = next.pages[0]
  const find = (id        ) => page?.sections.findIndex((s) => s.id === id) ?? -1
  switch (patch.op) {
    case 'set-meta':
      if (typeof patch.name === 'string' && patch.name.trim()) { next.name = patch.name.trim().slice(0, 60); next.dna = { ...next.dna, name: next.name } }
      if (typeof patch.prompt === 'string') next.prompt = patch.prompt.trim().slice(0, 600)
      break
    case 'set-dna':
      next.dna = patchDna(next.dna, patch)
      break
    case 'update-section': {
      const i = find(patch.sectionId)
      if (i < 0) break
      const s = page.sections[i]
      if (typeof patch.title === 'string') s.title = patch.title
      if (typeof patch.subtitle === 'string') s.subtitle = patch.subtitle
      if (patch.columns === 1 || patch.columns === 2 || patch.columns === 3) s.columns = patch.columns
      if (typeof patch.visible === 'boolean') s.visible = patch.visible
      if (Array.isArray(patch.blocks)) s.blocks = patch.blocks.filter((b) => typeof b === 'string')
      break
    }
    case 'reorder-section': {
      const i = find(patch.sectionId)
      const j = patch.direction === 'up' ? i - 1 : i + 1
      if (i < 0 || j < 0 || j >= page.sections.length) break
      ;[page.sections[i], page.sections[j]] = [page.sections[j], page.sections[i]]
      break
    }
    case 'add-section': {
      if (!page) break
      let n = page.sections.length + 1
      while (page.sections.some((s) => s.id === `${patch.kind}-${n}`)) n++
      page.sections.push({ id: `${patch.kind}-${n}`, kind: patch.kind, title: patch.title ?? DEFAULT_TITLES[patch.kind], subtitle: '', columns: 2, blocks: Array.isArray(patch.blocks) ? patch.blocks.filter((b) => typeof b === 'string') : [...DEFAULT_BLOCKS[patch.kind]], visible: true })
      break
    }
    case 'remove-section': {
      const i = find(patch.sectionId)
      if (i >= 0) page.sections.splice(i, 1)
      break
    }
  }
  return next
}

export function createDirectionVariants(prompt        , name         , archetype               ) {
  const base = { prompt, name, archetype }
  const make = (id        , label        , skin         , mode                    , density                                       , patch                                                          ) => {
    const spec = compileIntentToSpec({ ...base, skin, mode, density })
    return { id, label, skin, spec: patch ? applySpecPatch(spec, { op: 'set-dna', ...patch }) : spec }
  }
  return [
    make('alabaster-precision', 'Alabaster Precision', 'tacto', 'claro', 'equilibrada', null),
    make('technical-blueprint', 'Technical Blueprint', 'cobalto', 'claro', 'compacta', { radius: 10 }),
    make('obsidian-console', 'Obsidian Console', 'lima', 'oscuro', 'compacta', { radius: 6, stiffness: 600, damping: 32 }),
  ]
}

                                                                                                     
                                                                                                                                                                 

export function validateSpec(spec           , knownSlugs              )                 {
  const issues              = []
  let passed = 0
  const check = (ok         , issue           ) => { if (ok) passed++; else issues.push(issue) }
  check(spec.schemaVersion === '1.0.0', { severity: 'error', code: 'SCHEMA_VERSION', message: `schemaVersion «${String(spec.schemaVersion)}» no es compatible.`, fix: "Usa schemaVersion '1.0.0'." })
  for (const page of spec.pages) {
    check(typeof page.h1 === 'string' && page.h1.trim().length > 0, { severity: 'error', code: 'PAGE_NO_H1', message: `La página ${page.path} no tiene h1.`, fix: 'Define un h1 descriptivo.' })
    const visible = page.sections.filter((s) => s.visible)
    check(visible.length > 0, { severity: 'error', code: 'PAGE_NO_VISIBLE_SECTION', message: `La página ${page.path} no tiene secciones visibles.`, fix: 'Haz visible al menos una sección.' })
    check(page.sections.length <= spec.constraints.maxSectionsPerPage, { severity: 'warning', code: 'TOO_MANY_SECTIONS', message: `La página ${page.path} tiene ${page.sections.length} secciones (máximo recomendado ${spec.constraints.maxSectionsPerPage}).`, fix: 'Quita o fusiona secciones.' })
    const ids = new Set        ()
    for (const s of page.sections) {
      check(!ids.has(s.id), { severity: 'error', code: 'DUPLICATE_SECTION_ID', message: `El id de sección «${s.id}» está repetido en ${page.path}.`, fix: 'Usa ids únicos por página.' })
      ids.add(s.id)
      if (s.visible) check(s.blocks.length > 0, { severity: 'error', code: 'EMPTY_SECTION', message: `La sección «${s.id}» es visible pero no tiene bloques.`, fix: 'Añade al menos un bloque o escóndela.' })
      for (const slug of s.blocks) {
        check(/^[a-z0-9-]+$/.test(slug), { severity: 'error', code: 'INVALID_SLUG', message: `«${slug}» (sección ${s.id}) no es un slug válido.`, fix: 'Usa solo minúsculas, números y guiones.' })
        if (knownSlugs) check(knownSlugs.has(slug), { severity: 'error', code: 'UNKNOWN_BLOCK', message: `El bloque «${slug}» (sección ${s.id}) no existe en el catálogo.`, fix: 'Elige un slug de /r/catalog.json.' })
      }
    }
  }
  const dnaValidation = validateDna(spec.dna)
  const errors = issues.filter((i) => i.severity === 'error').length + dnaValidation.summary.errors
  const warnings = issues.length - issues.filter((i) => i.severity === 'error').length + dnaValidation.summary.warnings
  return { valid: errors === 0, summary: { passed: passed + dnaValidation.summary.passed, warnings, errors }, dnaValidation, issues }
}

                                                                                                                                                   

export function compileSpecToFiles(spec           , options                                                             = {})                         {
  const meta = options.blockMeta ?? {}
  const lit = (value         ) => JSON.stringify(value).replace(/</g, '\\u003c')
  const page = spec.pages[0]
  const sections = page.sections.filter((s) => s.visible)
  const slugs = [...new Set(sections.flatMap((s) => s.blocks))]
  const tag = (slug        ) => meta[slug]?.exportName ?? meta[slug]?.file ?? pascal(slug)
  const imports = slugs.map((slug) => {
    const m = meta[slug]
    return m?.dir ? `import { ${tag(slug)} } from '@/vendor/bencho/${m.dir}/${m.file}'` : `import ${tag(slug)} from '@/blocks/${m?.file ?? pascal(slug)}'`
  })
  const body = sections.map((s) => `        <section className="tacto-section" aria-labelledby={${lit(s.id)}}>
          <header>
            ${s.badge ? `<span className="tacto-badge">{${lit(s.badge)}}</span>\n            ` : ''}<h2 id={${lit(s.id)}}>{${lit(s.title)}}</h2>
            ${s.subtitle ? `<p>{${lit(s.subtitle)}}</p>` : ''}
          </header>
          <div className="tacto-grid" data-columns={${Math.min(3, Math.max(1, Math.trunc(Number(s.columns)) || 1))}}>
${s.blocks.map((slug) => `            <div><${tag(slug)} /></div>`).join('\n')}
          </div>
        </section>`).join('\n')
  const app = `import { FeelProvider } from '@/lib/feel'
import '@/blocks/blocks.css'
import './tokens.css'
${imports.join('\n')}

export default function App() {
  return (
    <FeelProvider>
      <main className="tacto-app">
        <h1>{${lit(page.h1)}}</h1>
${body}
      </main>
    </FeelProvider>
  )
}
`
  const gap = { compacta: 12, equilibrada: 16, amplia: 24 }[spec.dna.geometry.density]
  const css = `${toCssTokens(spec.dna)}
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--sans); }
.tacto-app { max-width: ${spec.dna.geometry.maxWidth}px; margin: 0 auto; padding: ${gap * 2}px ${gap}px; display: grid; gap: ${gap * 2}px; }
.tacto-app h1 { font: 650 clamp(30px, 4vw, 52px)/1.05 var(--display); letter-spacing: ${spec.dna.typography.tightTracking}; margin: 0; text-wrap: balance; }
.tacto-section { display: grid; gap: ${gap}px; padding: ${gap}px; border: ${spec.dna.geometry.borderWidth}px solid var(--line-strong); border-radius: var(--r); background: var(--surface); }
.tacto-section header { display: grid; gap: 4px; }
.tacto-section h2 { font: 650 22px var(--display); margin: 0; }
.tacto-section p { color: var(--muted); margin: 0; }
.tacto-badge { justify-self: start; padding: 2px 8px; border: 1px solid var(--line-strong); border-radius: var(--r-xs); font: 500 11px var(--mono); color: var(--accent-text); }
.tacto-grid { display: grid; gap: ${gap}px; align-items: start; justify-items: center; }
.tacto-grid > * { min-width: 0; max-width: 100%; }
.tacto-grid[data-columns='1'] { grid-template-columns: minmax(0, 1fr); }
.tacto-grid[data-columns='2'] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tacto-grid[data-columns='3'] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
@media (max-width: 720px) { .tacto-grid[data-columns] { grid-template-columns: minmax(0, 1fr); } }
`
  const origin = options.origin ?? 'https://bali-six-ebon.vercel.app'
  const brief = toAgentContext(spec.dna, { origin, recipeId: spec.recipeId, blocks: slugs.map((slug) => ({ slug, name: meta[slug]?.name ?? slug, use: meta[slug]?.use, avoid: meta[slug]?.avoid, a11y: meta[slug]?.a11y, ai: meta[slug]?.ai })) })
  const agents = `# ${spec.name.replace(/[<>\r\n]+/g, ' ')}\n\n> Generado por el compilador de Tacto (spec v${spec.schemaVersion}, revisión ${spec.revision}). Intención original: ${spec.prompt ? lit(spec.prompt) : '(sin descripción)'}\n\nArchivos: \`src/App.tsx\`, \`src/tokens.css\`, \`tacto.spec.json\`, \`tacto.dna.json\`.\n\n## Instala los bloques\n\n\`\`\`bash\nnpx shadcn@latest add ${slugs.map((s) => `${origin}/r/${s}.json`).join(' ')}\n\`\`\`\n\n${brief}`
  return {
    'src/App.tsx': app,
    'src/tokens.css': css,
    'tacto.spec.json': JSON.stringify(spec, null, 2),
    'tacto.dna.json': JSON.stringify(toDtcgJson(spec.dna), null, 2),
    'AGENTS.md': agents,
  }
}
