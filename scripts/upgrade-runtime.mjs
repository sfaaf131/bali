// Generado por scripts/build-registry.mjs a partir de src/platform/upgrade.ts. No lo edites.
// Tacto Upgrade: análisis estático y de solo lectura de CSS y TSX. Nunca ejecuta el código analizado.
import { DNA_PRESETS, toCssTokens } from './dna-runtime.mjs'
                                            

                                                                                                                                                                               
                             
               
                                                                                                                                
                            
                            
                      
 

const lineOf = (src        , index        ) => src.slice(0, index).split('\n').length
const clip = (s        ) => s.replace(/\s+/g, ' ').trim().slice(0, 120)
const COLOR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])|rgba?\([^)]*\)/g

function hueOf(color        )                                      {
  let r        , g        , b        
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1].slice(0, 6)
    ;[r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  } else {
    const nums = color.match(/[\d.]+/g)
    if (!nums || nums.length < 3) return null
    ;[r, g, b] = nums.slice(0, 3).map(Number)
  }
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min
  if (d === 0) return { hue: 0, sat: 0 }
  const hue = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return { hue: (hue * 60 + 360) % 360, sat: d / (1 - Math.abs(max + min - 1) || 1) }
}

// Devuelve el texto de una etiqueta JSX desde `start`, respetando llaves y comillas.
function tagAt(src        , start        )         {
  let depth = 0
  let quote = ''
  for (let i = start; i < src.length && i < start + 4000; i++) {
    const c = src[i]
    if (quote) { if (c === quote && src[i - 1] !== '\\') quote = ''; continue }
    if (depth === 0 && (c === '"' || c === "'")) { quote = c; continue }
    if (c === '{') depth++
    else if (c === '}') depth = Math.max(0, depth - 1)
    else if (c === '>' && depth === 0) return src.slice(start, i + 1)
  }
  return src.slice(start, start + 200)
}

function braceBlock(src        , open        )         {
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(open, i + 1) }
  }
  return src.slice(open, open + 400)
}

export function auditCssAndMarkup({ css = '', tsx = '', skin = 'tacto' }                                                 = {})                {
  const findings                   = []
  const add = (f                ) => findings.push(f)
  const preset = DNA_PRESETS[skin] ?? DNA_PRESETS.tacto
  const safeSkin = DNA_PRESETS[skin] ? skin : 'tacto'
  let hardcodedColorsCount = 0
  const radii = new Set        ()

  const style = css.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length))
  const decls = [...style.matchAll(/(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi)].filter((m) => !m[1].startsWith('--'))
  const seenColors = new Map                                          ()
  for (const m of decls) {
    for (const c of m[2].matchAll(COLOR)) {
      hardcodedColorsCount++
      const key = c[0].toLowerCase()
      const seen = seenColors.get(key)
      if (seen) seen.count++
      else seenColors.set(key, { count: 1, index: (m.index ?? 0) + m[0].indexOf(c[0]) })
    }
    if (m[1].toLowerCase() === 'border-radius') for (const px of m[2].matchAll(/(-?[\d.]+)px/g)) radii.add(Number(px[1]))
  }
  for (const [color, { count, index }] of seenColors) add({ code: 'HARDCODED_COLOR', severity: 'warning', file: 'css', line: lineOf(css, index), snippet: color, message: `El color ${color} está escrito a mano (${count} ${count === 1 ? 'vez' : 'veces'}).`, fix: 'Usa una variable del tema, como var(--ink), var(--surface) o var(--accent).' })
  if (radii.size > 3) add({ code: 'INCONSISTENT_RADII', severity: 'warning', file: 'css', message: `Hay ${radii.size} radios de esquina distintos (${[...radii].sort((a, b) => a - b).join(', ')} px).`, fix: `Reduce a ${preset.geometry.radius}, ${preset.geometry.radiusSm} y un radio pequeño con var(--r), var(--r-sm) y var(--r-xs).` })
  const big = [...radii].filter((r) => r >= 24)
  if (big.length) add({ code: 'OVERSIZED_RADIUS', severity: 'warning', file: 'css', message: `Radios de ${big.sort((a, b) => a - b).join(', ')} px dan formas de burbuja genéricas.`, fix: `Usa radios de ${preset.geometry.radius} px o menos con var(--r).` })

  for (const g of style.matchAll(/[a-z-]*gradient\([^;{}]*/gi)) {
    const text = g[0]
    const named = /purple|violet|indigo|fuchsia|magenta/i.test(text)
    const tinted = [...text.matchAll(COLOR)].some((c) => { const h = hueOf(c[0]); return h !== null && h.sat > 0.25 && h.hue >= 250 && h.hue <= 310 })
    if (named || tinted) { add({ code: 'PURPLE_GRADIENT_SLOP', severity: 'warning', file: 'css', line: lineOf(css, g.index ?? 0), snippet: clip(text), message: 'Degradado morado o violeta, un recurso genérico y sin identidad.', fix: 'Sustitúyelo por un fondo plano de var(--bg) o var(--surface) con un borde de 1 px.' }); break }
  }
  const blurs = [...style.matchAll(/(?<![-\w])backdrop-filter\s*:[^;{}]*blur\(/gi)].length
  if (blurs > 2) add({ code: 'GLASSMORPHISM_OVERUSE', severity: 'warning', file: 'css', message: `backdrop-filter con blur aparece ${blurs} veces.`, fix: 'Reserva el desenfoque para una sola barra superior y usa superficies opacas en el resto.' })
  const animated = /(?<![-\w])animation(?:-name)?\s*:\s*(?!none)/i.test(style) || /@keyframes/i.test(style)
  if (animated && !/@media[^{]*prefers-reduced-motion\s*:\s*reduce/i.test(style)) add({ code: 'MISSING_REDUCED_MOTION', severity: 'error', file: 'css', message: 'Hay animaciones sin una regla @media (prefers-reduced-motion: reduce).', fix: '@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition-duration: 0.01ms !important; } }' })

  for (const m of tsx.matchAll(/<img\b/g)) {
    const tag = tagAt(tsx, m.index ?? 0)
    if (!/\balt\s*=/.test(tag)) add({ code: 'MISSING_IMG_ALT', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(tag), message: 'Imagen sin atributo alt.', fix: 'Añade alt con una descripción, o alt="" si es decorativa.' })
  }
  for (const m of tsx.matchAll(/<(div|span)\b/g)) {
    const tag = tagAt(tsx, m.index ?? 0)
    if (/\bonClick\s*=/.test(tag) && !/role\s*=\s*\{?\s*["']button["']/.test(tag)) add({ code: 'NON_SEMANTIC_CLICK', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(tag), message: `<${m[1]}> con onClick no es accesible con teclado ni lector de pantalla.`, fix: 'Usa un <button type="button"> (o role="button" con tabIndex y manejo de Enter y Espacio).' })
  }
  for (const m of tsx.matchAll(/dangerouslySetInnerHTML/g)) add({ code: 'UNSAFE_HTML_SINK', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), message: 'dangerouslySetInnerHTML inserta HTML sin escapar.', fix: 'Renderiza el contenido como elementos de React; si no hay alternativa, sanea el HTML en el servidor.' })
  for (const m of tsx.matchAll(/style=\{\{/g)) {
    const block = braceBlock(tsx, (m.index ?? 0) + 'style='.length)
    const hex = block.match(/["']#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})["']/)
    if (hex) add({ code: 'INLINE_HARDCODED_COLOR', severity: 'warning', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(block), message: `Color ${hex[0]} escrito en un style en línea.`, fix: "Usa una variable del tema: style={{ color: 'var(--ink)' }}." })
  }
  const spring = tsx.match(/\bstiffness\s*:/)
  if (spring && !/useFeel/.test(tsx)) add({ code: 'UNUNIFIED_SPRING', severity: 'warning', file: 'tsx', line: lineOf(tsx, spring.index ?? 0), message: 'Resorte con stiffness fijo sin useFeel().', fix: 'Lee useFeel().spring para que todo el producto se mueva con el mismo resorte.' })

  const errors = findings.filter((f) => f.severity === 'error').length
  const summary = { totalFindings: findings.length, errors, warnings: findings.length - errors, hardcodedColorsCount, distinctRadiiCount: radii.size }
  const order = [...findings].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))
  const upgradeBrief = [
    `# Informe de Tacto Upgrade (piel ${safeSkin})`, '',
    `${summary.errors} errores, ${summary.warnings} avisos, ${hardcodedColorsCount} colores escritos a mano y ${radii.size} radios distintos.`, '',
    ...(order.length ? order.slice(0, 40).map((f) => `- [${f.severity}] ${f.code}${f.line ? ` (línea ${f.line})` : ''}: ${f.message} Arreglo: ${f.fix}`) : ['No se encontraron problemas.']), '',
    'Aplica primero los errores. Sustituye los colores por las variables de la identidad y reemplaza tokens.css por los tokens sugeridos.',
  ].join('\n')
  return { skin: safeSkin, summary, findings, suggestedTokensCss: toCssTokens(preset), upgradeBrief }
}
