// Generado por scripts/build-registry.mjs a partir de src/lib/dna.ts. No lo edites.
// Identidad de diseño portable de Tacto. Módulo puro: sin DOM ni React, para usarlo en el navegador y en Node.

                         
                                                                                        
                                                                                                                  
 
                                                                        
                         
            
              
                 
                     
               
                                 
                  
                 
                                                                                                        
                                                                                                                                       
                                                                                                                                                                       
                                                                                    
                                                                                                             
                             
                         
 

const SANS = "'Geist Variable', system-ui, -apple-system, 'Segoe UI', sans-serif"
const MONO = "'Geist Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace"
const MOTION_RULES = [
  'Lee el resorte con useFeel().spring; no escribas resortes propios.',
  'Pulsar es inmediato: la escala baja a 0.96-0.97 sin retardo y el rebote ocurre al soltar.',
  'Lo que entra viaja entre 8 y 18 px; salir es más rápido que entrar (alrededor de 180 ms).',
  'Con prefers-reduced-motion se quitan desplazamientos y escalas y quedan solo cambios de opacidad.',
]
const AUDIO_RULE = 'Un sonido por interacción, solo como respuesta a una acción directa del usuario; nunca al montar, en bucle ni con reproducción automática.'
const ACCESSIBILITY = { target: 'WCAG 2.2 AA', minTextContrast: 4.5, minLargeContrast: 3.0, minTouchTargetPx: 36 }         
const AVOID = [
  'Degradados morados o neón genéricos y tarjetas con brillo.',
  'Bloques grises sin borde ni jerarquía, con radios exagerados.',
  'Audio que se reproduce solo, al cargar la página o en bucle.',
  'Duraciones de resorte inventadas: usa el resorte global o la física del preajuste.',
  'Colores fijos en el código: usa las variables CSS del tema.',
  'Texto pequeño en color de acento: usa accentText, que supera 4.5:1.',
]

export const DNA_PRESETS                             = {
  tacto: {
    id: 'tacto', name: 'Tacto', tagline: 'Instrumento de precisión táctil',
    personality: 'Blanco limpio — tarjetas grises sin borde, radios amplios y un solo acento vermellón',
    skin: 'tacto', defaultMode: 'claro',
    light: { bg: '#ffffff', surface: '#ffffff', panel: '#f2f2f3', sunken: '#ececef', ink: '#17181a', muted: '#60636a', line: '#ececee', lineStrong: '#d9dadd', accent: '#ff5b22', accentText: '#c2360c', accentInk: '#17181a', ok: '#147a4b', bad: '#d8362f' },
    dark: { bg: '#000000', surface: '#1b1b1e', panel: '#121213', sunken: '#222226', ink: '#ffffff', muted: '#98989f', line: '#1f1f23', lineStrong: '#34343b', accent: '#ff6a35', accentText: '#ff8559', accentInk: '#17160f', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Plus Jakarta Sans Variable', 'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 28, radiusSm: 12, borderWidth: 1, density: 'equilibrada', maxWidth: 1560 },
    motion: { preset: 'elastico', stiffness: 430, damping: 17, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: true, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['context-meter', 'huddle', 'prompt-box', 'diff-view', 'tool-approval'],
    avoidPatterns: AVOID,
  },
  cobalto: {
    id: 'cobalto', name: 'Cobalto', tagline: 'Laboratorio técnico en azul cobalto',
    personality: 'Laboratorio técnico — azul cobalto, tipografía Geist y movimiento seco y exacto',
    skin: 'cobalto', defaultMode: 'claro',
    light: { bg: '#f1f3f8', surface: '#fbfcfe', panel: '#e5e9f2', sunken: '#dfe4ef', ink: '#0e1320', muted: '#525a70', line: '#d3d9e6', lineStrong: '#aeb7cc', accent: '#2f5bff', accentText: '#1a38b3', accentInk: '#ffffff', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0a0d16', surface: '#11151f', panel: '#151a26', sunken: '#1d2331', ink: '#eef0f7', muted: '#949bb0', line: '#232a3b', lineStrong: '#3a4359', accent: '#5b7fff', accentText: '#8aa4ff', accentInk: '#060914', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'equilibrada', maxWidth: 1560 },
    motion: { preset: 'seco', stiffness: 820, damping: 48, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: true, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['kpi-card', 'bar-chart', 'line-chart', 'data-table', 'elastic-slider'],
    avoidPatterns: AVOID,
  },
  bosque: {
    id: 'bosque', name: 'Bosque', tagline: 'Herramienta serena en verde bosque',
    personality: 'Herramienta serena — verde bosque, papel cálido y movimiento calmado de herramienta de trabajo',
    skin: 'bosque', defaultMode: 'claro',
    light: { bg: '#f1f3ea', surface: '#fbfcf8', panel: '#e4e8d9', sunken: '#dde2d0', ink: '#121910', muted: '#525d4c', line: '#d2d8c3', lineStrong: '#acb598', accent: '#12a066', accentText: '#08613c', accentInk: '#08140c', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0a0f0b', surface: '#111712', panel: '#151c16', sunken: '#1c251e', ink: '#ecf2ec', muted: '#91a094', line: '#222c24', lineStrong: '#394a3c', accent: '#2fc486', accentText: '#52dba0', accentInk: '#05100a', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Plus Jakarta Sans Variable', 'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'equilibrada', maxWidth: 1560 },
    motion: { preset: 'calma', stiffness: 190, damping: 28, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: true, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['agent-steps', 'tool-approval', 'prompt-box', 'donut-chart', 'sort-list'],
    avoidPatterns: AVOID,
  },
  chicle: {
    id: 'chicle', name: 'Chicle', tagline: 'Producto de consumo expresivo en rosa',
    personality: 'Producto de consumo expresivo — rosa intenso, tinta casi negra y resorte elástico con un rebote',
    skin: 'chicle', defaultMode: 'claro',
    light: { bg: '#faf1f4', surface: '#fffafc', panel: '#f1e2e9', sunken: '#ecdae3', ink: '#1c0e15', muted: '#6d4f5d', line: '#e8d2dc', lineStrong: '#cfaebf', accent: '#f0357f', accentText: '#a8174f', accentInk: '#1c0e15', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#130a0f', surface: '#1b1016', panel: '#201319', sunken: '#2a1a22', ink: '#f8eef2', muted: '#a8909c', line: '#31202a', lineStrong: '#4e3443', accent: '#ff5c9d', accentText: '#ff85b6', accentInk: '#1a0810', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Plus Jakarta Sans Variable', 'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'equilibrada', maxWidth: 1560 },
    motion: { preset: 'elastico', stiffness: 430, damping: 17, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: true, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['hold-button', 'magnetic-button', 'rating', 'card-swap', 'asset-swap'],
    avoidPatterns: AVOID,
  },
  lima: {
    id: 'lima', name: 'Lima', tagline: 'Consola de desarrollo en verde lima',
    personality: 'Consola de desarrollo — verde lima, titulares en mono y movimiento seco sin rebote',
    skin: 'lima', defaultMode: 'oscuro',
    light: { bg: '#f3f4ec', surface: '#fbfcf6', panel: '#e5e8d8', sunken: '#dee2cf', ink: '#11130b', muted: '#565a45', line: '#d3d6c1', lineStrong: '#adb293', accent: '#7aa800', accentText: '#466600', accentInk: '#11130b', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0b0c08', surface: '#12140d', panel: '#171a10', sunken: '#1f2316', ink: '#f1f4e6', muted: '#9aa088', line: '#262a1b', lineStrong: '#3f4630', accent: '#c2f03a', accentText: '#cdf560', accentInk: '#10130a', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Plus Jakarta Sans Variable', 'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'equilibrada', maxWidth: 1560 },
    motion: { preset: 'seco', stiffness: 820, damping: 48, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: true, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['huddle', 'diff-view', 'tool-approval', 'agent-steps', 'data-table'],
    avoidPatterns: AVOID,
  },
}

                            
            
              
                 
                  
                                                  
                                                
                             
                            
                        
 

export const LAYOUT_RECIPES                 = [
  {
    id: 'instrument-hero', name: 'Portada con instrumento',
    summary: 'Manifiesto editorial asimétrico junto a un banco de instrumentos interactivos reales, visible sin hacer scroll.',
    gridSpec: 'grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: clamp(28px, 4vw, 64px); align-items: center',
    breakpoints: [{ query: '(max-width: 1100px)', layout: 'Una columna: el texto primero y el instrumento debajo.' }, { query: '(max-width: 720px)', layout: 'Titular de 34-48 px, acciones apiladas y barra de telemetría en una columna.' }],
    density: 'equilibrada',
    recommendedBlocks: ['huddle', 'context-meter', 'wake-slider', 'card-swap'],
    compositionRules: ['El titular es una frase corta y concreta; el subtítulo explica en una línea qué se puede tocar.', 'El instrumento es un componente real y arrastrable, no una captura.', 'Debajo del banco va una barra de telemetría con los controles del resorte.', 'Los bordes son de 1 px y las etiquetas técnicas usan tipografía mono.'],
    antiPatterns: ['Una ilustración o captura estática en lugar del componente vivo.', 'Un degradado de fondo que compita con el instrumento.', 'Tres tarjetas de características idénticas bajo el titular.'],
  },
  {
    id: 'workbench-split', name: 'Banco de trabajo dividido',
    summary: 'Una bahía hundida de vista previa y un inspector fijo de precisión a la derecha.',
    gridSpec: 'grid-template-columns: minmax(0, 1fr) 312px; gap: 0; borde exterior de 1 px',
    breakpoints: [{ query: '(max-width: 940px)', layout: 'El inspector pasa debajo de la vista previa a todo el ancho.' }],
    density: 'compacta',
    recommendedBlocks: ['prompt-box', 'diff-view', 'tool-approval'],
    compositionRules: ['La vista previa ocupa la bahía con una cuadrícula técnica de 16 px y puede alternar claro y oscuro.', 'El inspector lista controles reales: cada deslizador cambia el componente de inmediato.', 'La acción principal (copiar para el agente) queda al pie del inspector.', 'Las pestañas tienen role="tab" y se pueden recorrer con el teclado.'],
    antiPatterns: ['Controles decorativos que no cambian nada.', 'Inspector flotante que tapa la vista previa.', 'Esconder la acción principal en un menú.'],
  },
  {
    id: 'specimen-catalog', name: 'Catálogo de especímenes',
    summary: 'Barra de consola fija y rejilla de tres columnas con placas de identificación; incluye un índice técnico sin demos.',
    gridSpec: 'grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; consola con position: sticky',
    breakpoints: [{ query: '(max-width: 1100px)', layout: 'Dos columnas.' }, { query: '(max-width: 720px)', layout: 'Una columna y consola estática.' }],
    density: 'equilibrada',
    recommendedBlocks: ['context-meter', 'hold-button', 'elastic-slider', 'magnetic-button'],
    compositionRules: ['Cada tarjeta es un marco de 1 px con la demo arriba y una placa inferior con número, nombre, origen y acciones.', 'La consola reúne origen, vista, búsqueda con atajo "/" y categorías con conteos reales.', 'El modo índice es una tabla sin demos montadas para recorrer cientos de bloques rápido.', 'Las demos se montan al acercarse a la pantalla.'],
    antiPatterns: ['Montar todas las demos a la vez.', 'Contadores o insignias inventadas.', 'Tarjetas sin borde sobre un fondo gris plano.'],
  },
  {
    id: 'agent-console', name: 'Consola de agente',
    summary: 'Sesión compacta de un agente de código: estado vivo, entrada, aprobación de comandos y revisión de cambios por bloques.',
    gridSpec: 'grid-template-columns: minmax(0, 1fr); gap: 12px; max-width: 720px; paneles con borde de 1 px',
    breakpoints: [{ query: '(min-width: 1100px)', layout: 'Dos columnas: la conversación a la izquierda y la revisión de cambios a la derecha.' }],
    density: 'compacta',
    recommendedBlocks: ['huddle', 'prompt-box', 'tool-approval', 'diff-view', 'agent-steps'],
    compositionRules: ['La cápsula de estado muestra siempre lo que hace el agente.', 'Nunca se ejecuta un comando antes de la aprobación; se muestra el comando literal.', 'Los cambios se revisan bloque por bloque y descartar nunca modifica archivos.', 'Los sonidos de éxito y error solo acompañan resultados.'],
    antiPatterns: ['Ejecutar acciones con efectos sin pedir permiso.', 'Ocultar el comando real detrás de un resumen.', 'Pedir permiso para acciones de solo lectura.'],
  },
  {
    id: 'telemetry-dashboard', name: 'Panel de telemetría',
    summary: 'Rejilla densa de métricas y gráficos con líneas finas, números tabulares y controles en vivo.',
    gridSpec: 'grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 12px; filas separadas por líneas de 1 px',
    breakpoints: [{ query: '(max-width: 940px)', layout: 'Seis columnas.' }, { query: '(max-width: 560px)', layout: 'Una columna.' }],
    density: 'compacta',
    recommendedBlocks: ['kpi-card', 'bar-chart', 'line-chart', 'donut-chart', 'data-table'],
    compositionRules: ['Los números usan cifras tabulares y tipografía mono.', 'Cada métrica indica su unidad y su periodo.', 'Los gráficos tienen etiqueta textual además del color.', 'Un único color de acento marca lo que importa.'],
    antiPatterns: ['Tarjetas con brillo neón y degradados.', 'Colores como único canal para distinguir series.', 'Valores que cambian varias veces por segundo.'],
  },
]

const HEX = /^#[0-9a-f]{6}$/i
const COLOR_KEYS                      = ['bg', 'surface', 'panel', 'sunken', 'ink', 'muted', 'line', 'lineStrong', 'accent', 'accentText', 'accentInk', 'ok', 'bad']
const clamp = (v        , min        , max        ) => Math.max(min, Math.min(max, v))
const num = (v         , fallback        , min        , max        ) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback)
const text = (v         , fallback        ) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : fallback)

                           
                
               
                  
                      
                                  
                            
                           
                                               
                                           
                                                                                          
                                     
                              
 

function mergeColors(base           , input                                )            {
  const out = { ...base }
  if (input && typeof input === 'object') for (const key of COLOR_KEYS) { const v = input[key]; if (typeof v === 'string' && HEX.test(v)) out[key] = v.toLowerCase() }
  return out
}

export function parseDnaOverride(input              = {})            {
  const source = input && typeof input === 'object' ? input : {}
  const base = DNA_PRESETS[source.base ?? 'tacto'] ?? DNA_PRESETS.tacto
  const m = source.motion ?? {}
  const g = source.geometry ?? {}
  const t = source.typography ?? {}
  const a = source.audio ?? {}
  const custom = [m.stiffness, m.damping, m.mass].some((v) => typeof v === 'number' && Number.isFinite(v))
  const preset = m.preset && ['calma', 'elastico', 'seco', 'personalizado'].includes(m.preset) ? m.preset : custom ? 'personalizado' : base.motion.preset
  return {
    ...base,
    id: source.name ? text(source.name, base.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || base.id : base.id,
    name: text(source.name, base.name),
    tagline: text(source.tagline, base.tagline),
    personality: text(source.personality, base.personality),
    defaultMode: source.defaultMode === 'oscuro' || source.defaultMode === 'claro' ? source.defaultMode : base.defaultMode,
    light: mergeColors(base.light, source.light),
    dark: mergeColors(base.dark, source.dark),
    typography: {
      display: text(t.display, base.typography.display), sans: text(t.sans, base.typography.sans), mono: text(t.mono, base.typography.mono),
      scaleRatio: num(t.scaleRatio, base.typography.scaleRatio, 1.1, 1.6), tightTracking: /^-?\d*\.?\d+(em|px)$/.test(t.tightTracking ?? '') ? (t.tightTracking          ) : base.typography.tightTracking,
    },
    geometry: {
      radius: num(g.radius, base.geometry.radius, 0, 32), radiusSm: num(g.radiusSm, base.geometry.radiusSm, 0, 24),
      borderWidth: num(g.borderWidth, base.geometry.borderWidth, 0, 4), maxWidth: num(g.maxWidth, base.geometry.maxWidth, 640, 2400),
      density: g.density === 'compacta' || g.density === 'amplia' || g.density === 'equilibrada' ? g.density : base.geometry.density,
    },
    motion: {
      ...base.motion, preset,
      stiffness: num(m.stiffness, base.motion.stiffness, 60, 1000), damping: num(m.damping, base.motion.damping, 4, 80), mass: num(m.mass, base.motion.mass, 0.3, 4),
    },
    audio: {
      ...base.audio, enabledByDefault: typeof a.enabledByDefault === 'boolean' ? a.enabledByDefault : base.audio.enabledByDefault,
      maxGain: num(a.maxGain, base.audio.maxGain, 0, 0.5), pitch: num(a.pitch, base.audio.pitch, 0.5, 1.8),
    },
    recommendedBlocks: Array.isArray(source.recommendedBlocks) ? source.recommendedBlocks.filter((s) => typeof s === 'string' && /^[a-z0-9-]+$/.test(s)).slice(0, 24) : base.recommendedBlocks,
  }
}

const family = (stack        ) => stack.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
export function toDtcgColor(hex        ) {
  const ok = HEX.test(hex)
  const components = [1, 3, 5].map((i) => (ok ? Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 10000) / 10000 : 0))
  return { colorSpace: 'srgb'         , components, hex: hex.toLowerCase() }
}
const colorTokens = (c           ) => Object.fromEntries(COLOR_KEYS.map((k) => [k, { $type: 'color', $value: toDtcgColor(c[k]) }]))

export function toDtcgJson(dna           ) {
  const px = (value        ) => ({ $type: 'dimension', $value: { value, unit: 'px' } })
  return {
    $schema: 'https://www.designtokens.org/tr/2025.10/format/',
    $description: `Identidad de diseño «${dna.name}» de Tacto: ${dna.tagline}.`,
    color: { light: colorTokens(dna.light), dark: colorTokens(dna.dark) },
    fontFamily: {
      display: { $type: 'fontFamily', $value: family(dna.typography.display) },
      sans: { $type: 'fontFamily', $value: family(dna.typography.sans) },
      mono: { $type: 'fontFamily', $value: family(dna.typography.mono) },
    },
    dimension: { radius: px(dna.geometry.radius), radiusSm: px(dna.geometry.radiusSm), borderWidth: px(dna.geometry.borderWidth), maxWidth: px(dna.geometry.maxWidth) },
    $extensions: {
      'dev.tacto': {
        version: '2.0.0', id: dna.id, name: dna.name, tagline: dna.tagline, personality: dna.personality, defaultMode: dna.defaultMode,
        motion: dna.motion, audio: dna.audio, accessibility: dna.accessibility, recommendedBlocks: dna.recommendedBlocks, avoidPatterns: dna.avoidPatterns,
      },
    },
  }
}

// Contraste y física

const channel = (v        ) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export function luminance(hex        )         {
  if (!HEX.test(hex)) return NaN
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrastRatio(hexA        , hexB        )         {
  const [a, b] = [luminance(hexA), luminance(hexB)]
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

                                                                                                                                                               
export function analyzeSpring(stiffness        , damping        , mass        )                 {
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  let x = 0, v = 0, settle = 0, peak = 0
  const dt = 1 / 1000
  for (let t = 0; t <= 2.5; t += dt) {
    v += ((-stiffness * (x - 1) - damping * v) / mass) * dt
    x += v * dt
    if (Math.abs(x - 1) > 0.01) settle = t
    if (x > peak) peak = x
  }
  return {
    zeta, omega: Math.sqrt(stiffness / mass), regime: zeta < 0.98 ? 'subamortiguado' : zeta > 1.02 ? 'sobreamortiguado' : 'crítico',
    settleMs: Math.round(settle * 1000), overshootPct: Math.max(0, Math.round((peak - 1) * 1000) / 10),
  }
}

                                                                                                                                                              
                                                                                                    
                                                                                                                                                                                    

const PAIRS                                               = [
  ['ink', 'bg', 4.5], ['ink', 'surface', 4.5], ['muted', 'bg', 4.5], ['muted', 'sunken', 4.5], ['accentText', 'bg', 4.5],
  ['accentText', 'surface', 4.5], ['ok', 'surface', 4.5], ['bad', 'surface', 4.5], ['accentInk', 'accent', 4.5],
]

export function validateDna(dna           )                {
  const issues             = []
  const contrast                  = []
  let passed = 0
  for (const [mode, colors] of [['claro', dna.light], ['oscuro', dna.dark]]         ) {
    for (const [fg, bg, required] of PAIRS) {
      const ratio = contrastRatio(colors[fg], colors[bg])
      const pass = Number.isFinite(ratio) && ratio >= required
      contrast.push({ mode, pair: `${fg}/${bg}`, foreground: colors[fg], background: colors[bg], ratio: Number.isFinite(ratio) ? Math.round(ratio * 100) / 100 : NaN, required, pass })
      if (pass) passed++
      else issues.push({
        severity: 'error', code: `CONTRAST_${fg.toUpperCase()}_${bg.toUpperCase()}`,
        message: Number.isFinite(ratio) ? `Tema ${mode}: ${fg} (${colors[fg]}) sobre ${bg} (${colors[bg]}) tiene contraste ${ratio.toFixed(2)}:1; se requiere ${required}:1.` : `Tema ${mode}: ${fg} o ${bg} no son colores hexadecimales de 6 dígitos.`,
        fix: `Oscurece o aclara ${fg} (o ${bg}) hasta alcanzar al menos ${required}:1 con la fórmula de luminancia de WCAG.`,
      })
    }
    const lead = contrastRatio(colors.ink, colors.bg)
    if (lead >= 4.5 && lead < 7) issues.push({ severity: 'warning', code: 'CONTRAST_INK_BG_IDEAL', message: `Tema ${mode}: ink sobre bg tiene ${lead.toFixed(2)}:1; lo ideal para el texto principal es 7:1.`, fix: 'Acerca ink al extremo opuesto de bg para llegar a 7:1.' })
  }

  const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
  const springOk = [true, true, true]
  if (spring.zeta < 0.25) { springOk[0] = false; issues.push({ severity: 'warning', code: 'SPRING_UNDERDAMPED', message: `El resorte oscila demasiado (razón de amortiguación ${spring.zeta.toFixed(2)}, rebote de ${spring.overshootPct} %).`, fix: 'Sube la amortiguación o baja la rigidez hasta una razón de al menos 0.25.' }) }
  if (spring.zeta > 1.8) { springOk[1] = false; issues.push({ severity: 'warning', code: 'SPRING_OVERDAMPED', message: `El resorte es demasiado pesado (razón de amortiguación ${spring.zeta.toFixed(2)}): se siente lento.`, fix: 'Baja la amortiguación o sube la rigidez hasta una razón menor de 1.8.' }) }
  if (spring.settleMs > 1200) { springOk[2] = false; issues.push({ severity: 'warning', code: 'SPRING_SLOW', message: `El resorte tarda ${spring.settleMs} ms en asentarse (límite recomendado: 1200 ms).`, fix: 'Sube la rigidez o ajusta la amortiguación para que se asiente en menos de 1200 ms.' }) }
  passed += springOk.filter(Boolean).length

  const g = dna.geometry
  const geometry                        = [
    [g.radius >= g.radiusSm, { severity: 'error', code: 'GEOMETRY_RADII', message: `El radio principal (${g.radius} px) es menor que el secundario (${g.radiusSm} px).`, fix: 'Haz que radius sea mayor o igual que radiusSm.' }],
    [g.borderWidth >= 0 && g.borderWidth <= 3, { severity: 'error', code: 'GEOMETRY_BORDER', message: `El grosor de borde (${g.borderWidth} px) está fuera del rango 0-3 px.`, fix: 'Usa un borde de entre 0 y 3 px; 1 px es lo habitual.' }],
    [dna.accessibility.minTouchTargetPx >= 36, { severity: 'error', code: 'TOUCH_TARGET', message: `El objetivo táctil mínimo (${dna.accessibility.minTouchTargetPx} px) es menor que 36 px.`, fix: 'Define un objetivo táctil mínimo de al menos 36 px.' }],
  ]
  for (const [ok, issue] of geometry) { if (ok) passed++; else issues.push(issue) }

  const errors = issues.filter((i) => i.severity === 'error').length
  const warnings = issues.length - errors
  return { valid: errors === 0, summary: { passed, warnings, errors }, contrast, spring, issues }
}

// Exportadores

const cssVars = (c           , indent = '  ') => [
  ['--bg', c.bg], ['--surface', c.surface], ['--panel', c.panel], ['--sunken', c.sunken], ['--ink', c.ink], ['--muted', c.muted], ['--line', c.line], ['--line-strong', c.lineStrong],
  ['--accent', c.accent], ['--accent-text', c.accentText], ['--accent-ink', c.accentInk], ['--ok', c.ok], ['--bad', c.bad],
].map(([k, v]) => `${indent}${k}: ${v};`).join('\n')
const radiusXs = (dna           ) => Math.max(2, Math.round(dna.geometry.radiusSm * 0.6))

const note = (text        ) => text.replace(/\*\/|[<>]|[\r\n]+/g, ' ')

export function toCssTokens(dna           )         {
  const { typography: t, geometry: g } = dna
  return `/* Tacto · ${note(dna.name)} · ${note(dna.tagline)} */
:root {
${cssVars(dna.light)}
  --display: ${t.display};
  --sans: ${t.sans};
  --mono: ${t.mono};
  --r: ${g.radius}px; --r-sm: ${g.radiusSm}px; --r-xs: ${radiusXs(dna)}px;
  --border: ${g.borderWidth}px;
  color-scheme: light;
}

[data-theme='oscuro'] {
${cssVars(dna.dark)}
  color-scheme: dark;
}
`
}

export function toTailwindTheme(dna           )         {
  const names                              = [['bg', 'bg'], ['surface', 'surface'], ['panel', 'panel'], ['sunken', 'sunken'], ['ink', 'ink'], ['muted', 'muted'], ['line', 'line'], ['line-strong', 'lineStrong'], ['accent', 'accent'], ['accent-text', 'accentText'], ['accent-ink', 'accentInk'], ['ok', 'ok'], ['bad', 'bad']]
  const block = (c           , indent        ) => names.map(([n, k]) => `${indent}--color-${n}: ${c[k]};`).join('\n')
  const { typography: t, geometry: g } = dna
  return `@import "tailwindcss";

@theme {
${block(dna.light, '  ')}
  --font-display: ${t.display};
  --font-sans: ${t.sans};
  --font-mono: ${t.mono};
  --radius-lg: ${g.radius}px;
  --radius-md: ${g.radiusSm}px;
  --radius-sm: ${radiusXs(dna)}px;
}

[data-theme='oscuro'] {
${block(dna.dark, '  ')}
}
`
}

                                                                                                                 

export function toAgentContext(dna           , options                                                                = {})         {
  const origin = (options.origin ?? '<origen del sitio>').replace(/\/$/, '')
  const recipe = LAYOUT_RECIPES.find((r) => r.id === options.recipeId)
  const blocks = options.blocks ?? []
  const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
  const names                              = [['bg', 'bg'], ['surface', 'surface'], ['panel', 'panel'], ['sunken', 'sunken'], ['ink', 'ink'], ['muted', 'muted'], ['line', 'line'], ['line-strong', 'lineStrong'], ['accent', 'accent'], ['accent-text', 'accentText'], ['accent-ink', 'accentInk'], ['ok', 'ok'], ['bad', 'bad']]
  const lines           = [
    `# Identidad de diseño: ${note(dna.name)}`, '', `> ${note(dna.tagline)}. ${note(dna.personality)}.`, '',
    '## Tokens', '', '| Variable | Claro | Oscuro |', '| --- | --- | --- |',
    ...names.map(([n, k]) => `| \`--${n}\` | \`${dna.light[k]}\` | \`${dna.dark[k]}\` |`), '',
    `Tipografía: titulares ${dna.typography.display.split(',')[0]}, texto ${dna.typography.sans.split(',')[0]}, datos ${dna.typography.mono.split(',')[0]}. Radios ${dna.geometry.radius}/${dna.geometry.radiusSm} px, borde de ${dna.geometry.borderWidth} px, densidad ${dna.geometry.density}, ancho máximo ${dna.geometry.maxWidth} px.`, '',
    '## Movimiento', '',
    `Resorte ${dna.motion.preset}: rigidez ${dna.motion.stiffness}, amortiguación ${dna.motion.damping}, masa ${dna.motion.mass} (razón de amortiguación ${spring.zeta.toFixed(2)}, se asienta en ${spring.settleMs} ms).`,
    ...dna.motion.rules.map((r) => `- ${r}`), '',
    '## Sonido', '', `- ${dna.audio.rule}`, `- Ganancia máxima ${dna.audio.maxGain}; tono ×${dna.audio.pitch}; ${dna.audio.enabledByDefault ? 'activado' : 'desactivado'} por defecto.`, '',
    '## Accesibilidad', '', `- Objetivo ${dna.accessibility.target}: texto ≥ ${dna.accessibility.minTextContrast}:1, texto grande ≥ ${dna.accessibility.minLargeContrast}:1, objetivos táctiles ≥ ${dna.accessibility.minTouchTargetPx} px.`, '- Usa accentText para texto pequeño en color de acento.', '',
  ]
  if (recipe) {
    lines.push(`## Disposición: ${recipe.name}`, '', recipe.summary, '', `- Rejilla: \`${recipe.gridSpec}\``, ...recipe.breakpoints.map((b) => `- \`${b.query}\`: ${b.layout}`), ...recipe.compositionRules.map((r) => `- ${r}`), '', 'Evita:', ...recipe.antiPatterns.map((r) => `- ${r}`), '')
  }
  const slugs = blocks.length ? blocks.map((b) => b.slug) : recipe?.recommendedBlocks ?? dna.recommendedBlocks
  if (blocks.length) {
    lines.push('## Bloques elegidos', '')
    for (const b of blocks) {
      lines.push(`- **${b.name}** (\`${b.slug}\`)`, ...([['Cuándo usarlo', b.use], ['Cuándo no', b.avoid], ['Accesibilidad', b.a11y], ['Notas para el agente', b.ai]]         ).filter(([, v]) => v).map(([k, v]) => `  - ${k}: ${v}`))
    }
    lines.push('')
  }
  lines.push('## Instalación', '', '```bash', `npx shadcn@latest add ${slugs.map((s) => `${origin}/r/${s}.json`).join(' ')}`, '```', '', 'Envuelve la aplicación una vez en `<FeelProvider>` e importa `src/blocks/blocks.css`.', '',
    '## Evita', '', ...dna.avoidPatterns.map((p) => `- ${p}`), '')
  return lines.join('\n')
}
