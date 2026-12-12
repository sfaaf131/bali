// Tacto Upgrade: static read-only CSS and TSX auditor. Never executes analyzed code.
import { DNA_PRESETS, toCssTokens } from '../lib/dna.ts'
import type { DnaSkin } from '../lib/dna.ts'

export type UpgradeFinding = { code: string; severity: 'error' | 'warning'; file: 'css' | 'tsx'; message: string; fix: string; line?: number; snippet?: string; path?: string }
export type UpgradeReport = {
  skin: DnaSkin
  summary: { totalFindings: number; errors: number; warnings: number; hardcodedColorsCount: number; distinctRadiiCount: number }
  findings: UpgradeFinding[]
  suggestedTokensCss: string
  upgradeBrief: string
}

const lineOf = (src: string, index: number) => src.slice(0, index).split('\n').length
const clip = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 120)
const COLOR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])|rgba?\([^)]*\)/g

function hueOf(color: string): { hue: number; sat: number } | null {
  let r: number, g: number, b: number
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

// Extracts a JSX opening tag starting at `start`, respecting nested braces and quotes.
function tagAt(src: string, start: number): string {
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

function braceBlock(src: string, open: number): string {
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(open, i + 1) }
  }
  return src.slice(open, open + 400)
}

export function auditCssAndMarkup({ css = '', tsx = '', skin = 'tacto' }: { css?: string; tsx?: string; skin?: DnaSkin } = {}): UpgradeReport {
  const findings: UpgradeFinding[] = []
  const add = (f: UpgradeFinding) => findings.push(f)
  const preset = DNA_PRESETS[skin] ?? DNA_PRESETS.tacto
  const safeSkin = DNA_PRESETS[skin] ? skin : 'tacto'
  let hardcodedColorsCount = 0
  const radii = new Set<number>()

  const style = css.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length))
  const decls = [...style.matchAll(/(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi)].filter((m) => !m[1].startsWith('--'))
  const seenColors = new Map<string, { count: number; index: number }>()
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
  for (const [color, { count, index }] of seenColors) add({ code: 'HARDCODED_COLOR', severity: 'warning', file: 'css', line: lineOf(css, index), snippet: color, message: `Color ${color} is hardcoded (${count} ${count === 1 ? 'time' : 'times'}).`, fix: 'Use a theme CSS variable such as var(--ink), var(--surface), or var(--accent).' })
  if (radii.size > 3) add({ code: 'INCONSISTENT_RADII', severity: 'warning', file: 'css', message: `Found ${radii.size} distinct border-radius values (${[...radii].sort((a, b) => a - b).join(', ')} px).`, fix: `Consolidate to ${preset.geometry.radius}, ${preset.geometry.radiusSm}, and a small radius via var(--r), var(--r-sm), and var(--r-xs).` })
  const big = [...radii].filter((r) => r >= 24)
  if (big.length) add({ code: 'OVERSIZED_RADIUS', severity: 'warning', file: 'css', message: `Border radii of ${big.sort((a, b) => a - b).join(', ')} px produce generic bubble shapes.`, fix: `Use radii of ${preset.geometry.radius} px or smaller via var(--r).` })

  for (const g of style.matchAll(/[a-z-]*gradient\([^;{}]*/gi)) {
    const text = g[0]
    const named = /purple|violet|indigo|fuchsia|magenta/i.test(text)
    const tinted = [...text.matchAll(COLOR)].some((c) => { const h = hueOf(c[0]); return h !== null && h.sat > 0.25 && h.hue >= 250 && h.hue <= 310 })
    if (named || tinted) { add({ code: 'PURPLE_GRADIENT_SLOP', severity: 'warning', file: 'css', line: lineOf(css, g.index ?? 0), snippet: clip(text), message: 'Generic purple/violet gradient detected.', fix: 'Replace with a flat var(--bg) or var(--surface) fill and a crisp 1px border.' }); break }
  }
  const blurs = [...style.matchAll(/(?<![-\w])backdrop-filter\s*:[^;{}]*blur\(/gi)].length
  if (blurs > 2) add({ code: 'GLASSMORPHISM_OVERUSE', severity: 'warning', file: 'css', message: `backdrop-filter blur appears ${blurs} times.`, fix: 'Reserve backdrop blur for a single sticky header and use solid surfaces elsewhere.' })
  const animationActive = decls.some((m) => {
    const prop = m[1].toLowerCase()
    if (prop !== 'animation' && prop !== 'animation-name') return false
    const value = m[2].replace(/\s*!important\s*$/i, '').trim()
    return value !== '' && !value.split(',').every((part) => part.trim().toLowerCase() === 'none')
  })
  const animated = animationActive || /@keyframes/i.test(style)
  if (animated && !/@media[^{]*prefers-reduced-motion\s*:\s*reduce/i.test(style)) add({ code: 'MISSING_REDUCED_MOTION', severity: 'error', file: 'css', message: 'CSS animations defined without a @media (prefers-reduced-motion: reduce) rule.', fix: '@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition-duration: 0.01ms !important; } }' })

  for (const m of tsx.matchAll(/<img\b/g)) {
    const tag = tagAt(tsx, m.index ?? 0)
    if (!/\balt\s*=/.test(tag)) add({ code: 'MISSING_IMG_ALT', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(tag), message: 'Image missing alt attribute.', fix: 'Add descriptive alt text, or alt="" if decorative.' })
  }
  for (const m of tsx.matchAll(/<(div|span)\b/g)) {
    const tag = tagAt(tsx, m.index ?? 0)
    if (/\bonClick\s*=/.test(tag) && !/role\s*=\s*\{?\s*["']button["']/.test(tag)) add({ code: 'NON_SEMANTIC_CLICK', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(tag), message: `<${m[1]}> with onClick is not keyboard or screen-reader accessible.`, fix: 'Use a native <button type="button"> (or role="button" with tabIndex and Enter/Space handling).' })
  }
  for (const m of tsx.matchAll(/dangerouslySetInnerHTML/g)) add({ code: 'UNSAFE_HTML_SINK', severity: 'error', file: 'tsx', line: lineOf(tsx, m.index ?? 0), message: 'dangerouslySetInnerHTML injects unescaped HTML.', fix: 'Render content as React elements; if HTML is unavoidable, sanitize it server-side.' })
  for (const m of tsx.matchAll(/style=\{\{/g)) {
    const block = braceBlock(tsx, (m.index ?? 0) + 'style='.length)
    const hex = block.match(/["']#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})["']/)
    if (hex) add({ code: 'INLINE_HARDCODED_COLOR', severity: 'warning', file: 'tsx', line: lineOf(tsx, m.index ?? 0), snippet: clip(block), message: `Hardcoded color ${hex[0]} in inline style.`, fix: "Use a theme variable: style={{ color: 'var(--ink)' }}." })
  }
  const spring = tsx.match(/\bstiffness\s*:/)
  if (spring && !/useFeel/.test(tsx)) add({ code: 'UNUNIFIED_SPRING', severity: 'warning', file: 'tsx', line: lineOf(tsx, spring.index ?? 0), message: 'Hardcoded spring stiffness without useFeel().', fix: 'Read useFeel().spring so the whole UI shares one motion curve.' })

  const errors = findings.filter((f) => f.severity === 'error').length
  const summary = { totalFindings: findings.length, errors, warnings: findings.length - errors, hardcodedColorsCount, distinctRadiiCount: radii.size }
  const order = [...findings].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))
  const upgradeBrief = [
    `# Tacto Upgrade Report (preset ${safeSkin})`, '',
    `${summary.errors} errors, ${summary.warnings} warnings, ${hardcodedColorsCount} hardcoded colors, and ${radii.size} distinct radii.`, '',
    ...(order.length ? order.slice(0, 40).map((f) => `- [${f.severity}] ${f.code}${f.line ? ` (line ${f.line})` : ''}: ${f.message} Fix: ${f.fix}`) : ['No issues found.']), '',
    'Fix errors first. Replace hardcoded colors with theme variables and adopt the suggested tokens.css.',
  ].join('\n')
  return { skin: safeSkin, summary, findings, suggestedTokensCss: toCssTokens(preset), upgradeBrief }
}
