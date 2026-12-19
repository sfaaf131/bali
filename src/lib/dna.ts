// Portable Tacto design identity. Pure module: no DOM or React, usable in both browsers and Node.

export type DnaColors = {
  bg: string; surface: string; panel: string; sunken: string; ink: string; muted: string
  line: string; lineStrong: string; accent: string; accentText: string; accentInk: string; ok: string; bad: string
}
export type DnaSkin = 'tacto' | 'cobalto' | 'bosque' | 'chicle' | 'lima'
export const DEFAULT_ORIGIN = 'https://bali-six-ebon.vercel.app'
// Single origin resolution for Vite metadata, registry generation, audits, Vision and API guards.
export function resolveSiteOrigin(env: Record<string, string | undefined> = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}): string {
  const explicit = (env.TACTO_URL ?? '').trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  const deployment = env.VERCEL_ENV === 'production' ? (env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL || '') : ''
  const base = deployment ? `https://${deployment.replace(/^https?:\/\//, '')}` : ''
  return (base || DEFAULT_ORIGIN).replace(/\/+$/, '')
}
export type DnaConfig = {
  id: string
  name: string
  tagline: string
  personality: string
  skin: DnaSkin
  defaultMode: 'light' | 'dark'
  light: DnaColors
  dark: DnaColors
  typography: { display: string; sans: string; mono: string; scaleRatio: number; tightTracking: string }
  geometry: { radius: number; radiusSm: number; borderWidth: number; density: 'compact' | 'balanced' | 'spacious'; maxWidth: number }
  motion: { preset: 'calm' | 'elastic' | 'snappy' | 'custom'; stiffness: number; damping: number; mass: number; reducedMotion: 'opacity-only'; rules: string[] }
  audio: { enabledByDefault: boolean; maxGain: number; pitch: number; rule: string }
  accessibility: { target: 'WCAG 2.2 AA'; minTextContrast: 4.5; minLargeContrast: 3.0; minTouchTargetPx: 36 }
  recommendedBlocks: string[]
  avoidPatterns: string[]
}

const SANS = "'Geist Variable', system-ui, -apple-system, 'Segoe UI', sans-serif"
const MONO = "'Geist Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace"
const PROVIDER_RULE = 'Read the spring from useFeel().spring; do not define incompatible custom springs.'
const MOTION_RULES = [
  PROVIDER_RULE,
  'Presses are immediate: scale drops to 0.96–0.97 without delay and rebounds on release.',
  'Entrances travel 8–18 px; exits are faster than entrances (~180 ms).',
  'With prefers-reduced-motion, remove translations and scales and keep opacity fades only.',
]
const AUDIO_RULE = 'Optional audio muted by default; at most one sound per direct user action, never on mount or in loops.'
const ACCESSIBILITY = { target: 'WCAG 2.2 AA', minTextContrast: 4.5, minLargeContrast: 3.0, minTouchTargetPx: 36 } as const
const AVOID = [
  'Generic purple/neon gradients and glowing cards.',
  'Borderless grey blocks without hierarchy or oversized bubble radii.',
  'Auto-playing or looping UI audio.',
  'Arbitrary spring durations: use the global spring or preset physics.',
  'Hardcoded hex colors in component code: use CSS theme variables.',
  'Small body text in brand accent: use accentText, which exceeds 4.5:1 contrast.',
]

export const DNA_PRESETS: Record<DnaSkin, DnaConfig> = {
  tacto: {
    id: 'tacto', name: 'Tacto', tagline: 'Tactile precision instrument',
    personality: 'Pure white & black surfaces, borderless neutral cards, clear radius hierarchy, and a single vermilion accent',
    skin: 'tacto', defaultMode: 'light',
    light: { bg: '#ffffff', surface: '#ffffff', panel: '#f2f2f3', sunken: '#ececef', ink: '#17181a', muted: '#60636a', line: '#ececee', lineStrong: '#d9dadd', accent: '#ff5b22', accentText: '#c2360c', accentInk: '#17181a', ok: '#147a4b', bad: '#d8362f' },
    dark: { bg: '#000000', surface: '#1b1b1e', panel: '#121213', sunken: '#222226', ink: '#ffffff', muted: '#98989f', line: '#1f1f23', lineStrong: '#34343b', accent: '#ff6a35', accentText: '#ff8559', accentInk: '#17160f', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Bricolage Grotesque Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 16, radiusSm: 8, borderWidth: 1, density: 'balanced', maxWidth: 1560 },
    motion: { preset: 'elastic', stiffness: 430, damping: 17, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: false, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['context-meter', 'huddle', 'prompt-box', 'diff-view', 'tool-approval'],
    avoidPatterns: AVOID,
  },
  cobalto: {
    id: 'cobalto', name: 'Cobalt', tagline: 'Technical lab in cobalt blue',
    personality: 'Technical laboratory — cobalt blue, Geist typography, and crisp zero-overshoot motion',
    skin: 'cobalto', defaultMode: 'light',
    light: { bg: '#f1f3f8', surface: '#fbfcfe', panel: '#e5e9f2', sunken: '#dfe4ef', ink: '#0e1320', muted: '#525a70', line: '#d3d9e6', lineStrong: '#aeb7cc', accent: '#2f5bff', accentText: '#1a38b3', accentInk: '#ffffff', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0a0d16', surface: '#11151f', panel: '#151a26', sunken: '#1d2331', ink: '#eef0f7', muted: '#949bb0', line: '#232a3b', lineStrong: '#3a4359', accent: '#5b7fff', accentText: '#8aa4ff', accentInk: '#060914', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Geist Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'balanced', maxWidth: 1560 },
    motion: { preset: 'snappy', stiffness: 820, damping: 48, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: false, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['kpi-card', 'bar-chart', 'line-chart', 'data-table', 'elastic-slider'],
    avoidPatterns: AVOID,
  },
  bosque: {
    id: 'bosque', name: 'Forest', tagline: 'Calm workbench in forest green',
    personality: 'Serene utility — forest green, warm paper surfaces, and calm productivity-oriented springs',
    skin: 'bosque', defaultMode: 'light',
    light: { bg: '#f1f3ea', surface: '#fbfcf8', panel: '#e4e8d9', sunken: '#dde2d0', ink: '#121910', muted: '#525d4c', line: '#d2d8c3', lineStrong: '#acb598', accent: '#12a066', accentText: '#08613c', accentInk: '#08140c', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0a0f0b', surface: '#111712', panel: '#151c16', sunken: '#1c251e', ink: '#ecf2ec', muted: '#91a094', line: '#222c24', lineStrong: '#394a3c', accent: '#2fc486', accentText: '#52dba0', accentInk: '#05100a', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Bricolage Grotesque Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'balanced', maxWidth: 1560 },
    motion: { preset: 'calm', stiffness: 190, damping: 28, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: false, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['agent-steps', 'tool-approval', 'prompt-box', 'stacked-bars', 'sort-list'],
    avoidPatterns: AVOID,
  },
  chicle: {
    id: 'chicle', name: 'Bubblegum', tagline: 'Expressive consumer UI in vivid rose',
    personality: 'Expressive consumer product — vivid rose accent, deep ink, and elastic tactile rebound',
    skin: 'chicle', defaultMode: 'light',
    light: { bg: '#faf1f4', surface: '#fffafc', panel: '#f1e2e9', sunken: '#ecdae3', ink: '#1c0e15', muted: '#6d4f5d', line: '#e8d2dc', lineStrong: '#cfaebf', accent: '#f0357f', accentText: '#a8174f', accentInk: '#1c0e15', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#130a0f', surface: '#1b1016', panel: '#201319', sunken: '#2a1a22', ink: '#f8eef2', muted: '#a8909c', line: '#31202a', lineStrong: '#4e3443', accent: '#ff5c9d', accentText: '#ff85b6', accentInk: '#1a0810', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Bricolage Grotesque Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'balanced', maxWidth: 1560 },
    motion: { preset: 'elastic', stiffness: 430, damping: 17, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: false, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['hold-button', 'magnetic-button', 'like', 'card-swap', 'asset-swap'],
    avoidPatterns: AVOID,
  },
  lima: {
    id: 'lima', name: 'Lima', tagline: 'Developer console in acid lime',
    personality: 'Developer console — lime accent, monospace telemetry, and snappy zero-overshoot springs',
    skin: 'lima', defaultMode: 'dark',
    light: { bg: '#f3f4ec', surface: '#fbfcf6', panel: '#e5e8d8', sunken: '#dee2cf', ink: '#11130b', muted: '#565a45', line: '#d3d6c1', lineStrong: '#adb293', accent: '#7aa800', accentText: '#466600', accentInk: '#11130b', ok: '#0f6a40', bad: '#b3241e' },
    dark: { bg: '#0b0c08', surface: '#12140d', panel: '#171a10', sunken: '#1f2316', ink: '#f1f4e6', muted: '#9aa088', line: '#262a1b', lineStrong: '#3f4630', accent: '#c2f03a', accentText: '#cdf560', accentInk: '#10130a', ok: '#34d17a', bad: '#ff6b63' },
    typography: { display: "'Bricolage Grotesque Variable', system-ui, sans-serif", sans: SANS, mono: MONO, scaleRatio: 1.25, tightTracking: '-0.035em' },
    geometry: { radius: 14, radiusSm: 8, borderWidth: 1, density: 'balanced', maxWidth: 1560 },
    motion: { preset: 'snappy', stiffness: 820, damping: 48, mass: 1, reducedMotion: 'opacity-only', rules: MOTION_RULES },
    audio: { enabledByDefault: false, maxGain: 0.22, pitch: 1, rule: AUDIO_RULE },
    accessibility: ACCESSIBILITY,
    recommendedBlocks: ['huddle', 'diff-view', 'tool-approval', 'agent-steps', 'data-table'],
    avoidPatterns: AVOID,
  },
}

export const SKINS = Object.keys(DNA_PRESETS) as DnaSkin[]

export type LayoutRecipe = {
  id: string
  name: string
  summary: string
  gridSpec: string
  breakpoints: { query: string; layout: string }[]
  density: 'compact' | 'balanced' | 'spacious'
  recommendedBlocks: string[]
  compositionRules: string[]
  antiPatterns: string[]
}

export const LAYOUT_RECIPES: LayoutRecipe[] = [
  {
    id: 'instrument-hero', name: 'Instrument hero',
    summary: 'Asymmetric editorial headline paired with live interactive components visible above the fold.',
    gridSpec: 'grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: clamp(28px, 4vw, 64px); align-items: center',
    breakpoints: [{ query: '(max-width: 1100px)', layout: 'Single column: headline first, live blocks underneath.' }, { query: '(max-width: 720px)', layout: '34–48 px display headline, stacked actions, single-column showcase.' }],
    density: 'balanced',
    recommendedBlocks: ['huddle', 'context-meter', 'wake-slider', 'card-swap'],
    compositionRules: ['Keep the headline concrete and concise; let the subtitle clarify what can be copied or installed.', 'Showcase real interactive components instead of static screenshots.', 'Use crisp 1px borders and monospace labels for technical metadata.', 'Align the hero width with the gallery grid below.'],
    antiPatterns: ['Static mockups instead of live interactive components.', 'Decorative background gradients competing with components.', 'Three generic identical feature cards under the hero.'],
  },
  {
    id: 'workbench-split', name: 'Split workbench',
    summary: 'Wide live preview bay paired with a fixed precision inspector sidebar on the right.',
    gridSpec: 'grid-template-columns: minmax(0, 1fr) 312px; gap: 0; 1px outer hairline',
    breakpoints: [{ query: '(max-width: 940px)', layout: 'Inspector moves below the preview bay at full width.' }],
    density: 'compact',
    recommendedBlocks: ['prompt-box', 'diff-view', 'tool-approval'],
    compositionRules: ['Preview bay supports light/dark testing and responsive width toggles.', 'Every inspector slider updates the live component immediately.', 'Pin the primary action ("Copy for agent") to the bottom of the inspector.', 'Expose role="tab" tabs with full keyboard navigation.'],
    antiPatterns: ['Decorative controls that change nothing.', 'Floating inspector overlapping the preview.', 'Burying the copy/install action inside a menu.'],
  },
  {
    id: 'specimen-catalog', name: 'Specimen catalog',
    summary: 'Sticky filter toolbar above an aligned 3-column flush CSS Grid with hover-revealed actions.',
    gridSpec: 'grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: stretch',
    breakpoints: [{ query: '(max-width: 1023px)', layout: 'Two equal columns.' }, { query: '(max-width: 639px)', layout: 'Single column with stacked filter bar.' }],
    density: 'balanced',
    recommendedBlocks: ['context-meter', 'hold-button', 'elastic-slider', 'magnetic-button'],
    compositionRules: ['Each card renders a live demo with hover/focus actions for CLI copy and workbench inspection.', 'Combine category chips with accent-insensitive "/" keyboard search.', 'Keep row heights aligned so the grid ends flush.', 'Lazy-mount demos as cards approach the viewport.'],
    antiPatterns: ['Mounting all demos simultaneously on initial load.', 'Fake metrics or decorative badges.', 'Unaligned masonry columns leaving orphan cards at the bottom.'],
  },
  {
    id: 'agent-console', name: 'Agent console',
    summary: 'Compact coding-agent workspace combining live status, prompt input, tool approval, and diff review.',
    gridSpec: 'grid-template-columns: minmax(0, 1fr); gap: 12px; max-width: 720px; 1px bordered panels',
    breakpoints: [{ query: '(min-width: 1100px)', layout: 'Two columns: session stream on the left and diff review on the right.' }],
    density: 'compact',
    recommendedBlocks: ['huddle', 'prompt-box', 'tool-approval', 'diff-view', 'agent-steps'],
    compositionRules: ['Keep live agent status visible at all times.', 'Never execute side-effecting commands without explicit user approval showing the literal command.', 'Review diffs hunk by hunk; dismissing never mutates files.', 'Trigger success/error audio only on explicit outcomes.'],
    antiPatterns: ['Executing destructive actions without confirmation.', 'Hiding the actual shell command behind a vague summary.', 'Prompting for approval on read-only operations.'],
  },
  {
    id: 'telemetry-dashboard', name: 'Telemetry dashboard',
    summary: 'Dense metrics and charts grid with crisp hairlines, tabular numbers, and live controls.',
    gridSpec: 'grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 12px; 1px hairline dividers',
    breakpoints: [{ query: '(max-width: 940px)', layout: 'Six columns.' }, { query: '(max-width: 560px)', layout: 'Single column.' }],
    density: 'compact',
    recommendedBlocks: ['kpi-card', 'bar-chart', 'line-chart', 'stacked-bars', 'data-table'],
    compositionRules: ['Render figures with tabular numerals and monospace alignment.', 'Label every metric with its unit and time window.', 'Pair chart colors with text labels so color is never the sole channel.', 'Reserve one accent color for what actually needs attention.'],
    antiPatterns: ['Neon glowing cards and purple gradients.', 'Color-only chart legends.', 'Metrics flickering multiple times per second.'],
  },
]

const HEX = /^#[0-9a-f]{6}$/i
const COLOR_KEYS: (keyof DnaColors)[] = ['bg', 'surface', 'panel', 'sunken', 'ink', 'muted', 'line', 'lineStrong', 'accent', 'accentText', 'accentInk', 'ok', 'bad']
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const num = (v: unknown, fallback: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback)
const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : fallback)

export type DnaOverride = {
  base?: DnaSkin
  name?: string
  tagline?: string
  personality?: string
  defaultMode?: 'light' | 'dark' | 'claro' | 'oscuro'
  light?: Partial<DnaColors>
  dark?: Partial<DnaColors>
  typography?: Partial<DnaConfig['typography']>
  geometry?: Partial<Omit<DnaConfig['geometry'], 'density'> & { density: DnaConfig['geometry']['density'] | 'compacta' | 'equilibrada' | 'amplia' }>
  motion?: Partial<Omit<Pick<DnaConfig['motion'], 'preset' | 'stiffness' | 'damping' | 'mass'>, 'preset'> & { preset: DnaConfig['motion']['preset'] | 'calma' | 'elastico' | 'seco' | 'personalizado' }>
  audio?: Partial<DnaConfig['audio']>
  recommendedBlocks?: string[]
}

function mergeColors(base: DnaColors, input: Partial<DnaColors> | undefined): DnaColors {
  const out = { ...base }
  if (input && typeof input === 'object') for (const key of COLOR_KEYS) { const v = input[key]; if (typeof v === 'string' && HEX.test(v)) out[key] = v.toLowerCase() }
  return out
}

export function parseDnaOverride(input: DnaOverride = {}): DnaConfig {
  const source = input && typeof input === 'object' ? input : {}
  const base = DNA_PRESETS[source.base ?? 'tacto'] ?? DNA_PRESETS.tacto
  const m = source.motion ?? {}
  const g = source.geometry ?? {}
  const t = source.typography ?? {}
  const a = source.audio ?? {}
  const custom = [m.stiffness, m.damping, m.mass].some((v) => typeof v === 'number' && Number.isFinite(v))
  const legacyPreset = { calma: 'calm', elastico: 'elastic', seco: 'snappy', personalizado: 'custom' } as const
  const rawPreset = m.preset as keyof typeof legacyPreset | DnaConfig['motion']['preset'] | undefined
  const preset = rawPreset && ['calm', 'elastic', 'snappy', 'custom'].includes(rawPreset) ? rawPreset as DnaConfig['motion']['preset'] : rawPreset && rawPreset in legacyPreset ? legacyPreset[rawPreset as keyof typeof legacyPreset] : custom ? 'custom' : base.motion.preset
  return {
    ...base,
    id: source.name ? text(source.name, base.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || base.id : base.id,
    name: text(source.name, base.name),
    tagline: text(source.tagline, base.tagline),
    personality: text(source.personality, base.personality),
    defaultMode: source.defaultMode === 'dark' || source.defaultMode === 'oscuro' ? 'dark' : source.defaultMode === 'light' || source.defaultMode === 'claro' ? 'light' : base.defaultMode,
    light: mergeColors(base.light, source.light),
    dark: mergeColors(base.dark, source.dark),
    typography: {
      display: text(t.display, base.typography.display), sans: text(t.sans, base.typography.sans), mono: text(t.mono, base.typography.mono),
      scaleRatio: num(t.scaleRatio, base.typography.scaleRatio, 1.1, 1.6), tightTracking: /^-?\d*\.?\d+(em|px)$/.test(t.tightTracking ?? '') ? (t.tightTracking as string) : base.typography.tightTracking,
    },
    geometry: {
      radius: num(g.radius, base.geometry.radius, 0, 32), radiusSm: num(g.radiusSm, base.geometry.radiusSm, 0, 24),
      borderWidth: num(g.borderWidth, base.geometry.borderWidth, 0, 4), maxWidth: num(g.maxWidth, base.geometry.maxWidth, 640, 2400),
      density: g.density === 'compact' || g.density === 'compacta' ? 'compact' : g.density === 'spacious' || g.density === 'amplia' ? 'spacious' : g.density === 'balanced' || g.density === 'equilibrada' ? 'balanced' : base.geometry.density,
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

const family = (stack: string) => stack.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
export function toDtcgColor(hex: string) {
  const ok = HEX.test(hex)
  const components = [1, 3, 5].map((i) => (ok ? Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 10000) / 10000 : 0))
  return { colorSpace: 'srgb' as const, components, hex: hex.toLowerCase() }
}
const colorTokens = (c: DnaColors) => Object.fromEntries(COLOR_KEYS.map((k) => [k, { $type: 'color', $value: toDtcgColor(c[k]) }]))

export function toDtcgJson(dna: DnaConfig) {
  const px = (value: number) => ({ $type: 'dimension', $value: { value, unit: 'px' } })
  return {
    $schema: 'https://www.designtokens.org/tr/2025.10/format/',
    $description: `Tacto "${dna.name}" design identity: ${dna.tagline}.`,
    color: { light: colorTokens(dna.light), dark: colorTokens(dna.dark) },
    fontFamily: {
      display: { $type: 'fontFamily', $value: family(dna.typography.display) },
      sans: { $type: 'fontFamily', $value: family(dna.typography.sans) },
      mono: { $type: 'fontFamily', $value: family(dna.typography.mono) },
    },
    dimension: { radius: px(dna.geometry.radius), radiusSm: px(dna.geometry.radiusSm), borderWidth: px(dna.geometry.borderWidth), maxWidth: px(dna.geometry.maxWidth) },
    $extensions: {
      'dev.tacto': {
        version: '2.1.0', id: dna.id, name: dna.name, tagline: dna.tagline, personality: dna.personality, defaultMode: dna.defaultMode,
        motion: dna.motion, audio: dna.audio, accessibility: dna.accessibility, recommendedBlocks: dna.recommendedBlocks, avoidPatterns: dna.avoidPatterns,
      },
    },
  }
}

// Contrast and spring physics

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export function luminance(hex: string): number {
  if (!HEX.test(hex)) return NaN
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrastRatio(hexA: string, hexB: string): number {
  const [a, b] = [luminance(hexA), luminance(hexB)]
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export type SpringAnalysis = { zeta: number; omega: number; regime: 'underdamped' | 'critical' | 'overdamped'; settleMs: number; overshootPct: number }
export function analyzeSpring(stiffness: number, damping: number, mass: number): SpringAnalysis {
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
    zeta, omega: Math.sqrt(stiffness / mass), regime: zeta < 0.98 ? 'underdamped' : zeta > 1.02 ? 'overdamped' : 'critical',
    settleMs: Math.round(settle * 1000), overshootPct: Math.max(0, Math.round((peak - 1) * 1000) / 10),
  }
}

export type ContrastCheck = { mode: 'light' | 'dark'; pair: string; foreground: string; background: string; ratio: number; required: number; pass: boolean }
export type DnaIssue = { severity: 'error' | 'warning'; code: string; message: string; fix: string }
export type DnaValidation = { valid: boolean; summary: { passed: number; warnings: number; errors: number }; contrast: ContrastCheck[]; spring: SpringAnalysis; issues: DnaIssue[] }

const PAIRS: [keyof DnaColors, keyof DnaColors, number][] = [
  ['ink', 'bg', 4.5], ['ink', 'surface', 4.5], ['muted', 'bg', 4.5], ['muted', 'sunken', 4.5], ['accentText', 'bg', 4.5],
  ['accentText', 'surface', 4.5], ['ok', 'surface', 4.5], ['bad', 'surface', 4.5], ['accentInk', 'accent', 4.5],
]

export function validateDna(dna: DnaConfig): DnaValidation {
  const issues: DnaIssue[] = []
  const contrast: ContrastCheck[] = []
  let passed = 0
  for (const [mode, colors] of [['light', dna.light], ['dark', dna.dark]] as const) {
    for (const [fg, bg, required] of PAIRS) {
      const ratio = contrastRatio(colors[fg], colors[bg])
      const pass = Number.isFinite(ratio) && ratio >= required
      contrast.push({ mode, pair: `${fg}/${bg}`, foreground: colors[fg], background: colors[bg], ratio: Number.isFinite(ratio) ? Math.round(ratio * 100) / 100 : NaN, required, pass })
      if (pass) passed++
      else issues.push({
        severity: 'error', code: `CONTRAST_${fg.toUpperCase()}_${bg.toUpperCase()}`,
        message: Number.isFinite(ratio) ? `${mode === 'dark' ? 'Dark' : 'Light'} theme: ${fg} (${colors[fg]}) on ${bg} (${colors[bg]}) has contrast ${ratio.toFixed(2)}:1; requires ${required}:1.` : `${mode === 'dark' ? 'Dark' : 'Light'} theme: ${fg} or ${bg} is not a 6-digit hex color.`,
        fix: `Adjust ${fg} (or ${bg}) to reach at least ${required}:1 under WCAG relative luminance.`,
      })
    }
    const lead = contrastRatio(colors.ink, colors.bg)
    if (lead >= 4.5 && lead < 7) issues.push({ severity: 'warning', code: 'CONTRAST_INK_BG_IDEAL', message: `${mode === 'dark' ? 'Dark' : 'Light'} theme: ink on bg is ${lead.toFixed(2)}:1; 7:1 is ideal for primary text.`, fix: 'Move ink further from bg to reach 7:1.' })
  }

  const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
  const springOk = [true, true, true]
  if (spring.zeta < 0.25) { springOk[0] = false; issues.push({ severity: 'warning', code: 'SPRING_UNDERDAMPED', message: `Spring oscillates too much (damping ratio ${spring.zeta.toFixed(2)}, overshoot ${spring.overshootPct}%).`, fix: 'Increase damping or lower stiffness until damping ratio is at least 0.25.' }) }
  if (spring.zeta > 1.8) { springOk[1] = false; issues.push({ severity: 'warning', code: 'SPRING_OVERDAMPED', message: `Spring feels sluggish (damping ratio ${spring.zeta.toFixed(2)}).`, fix: 'Lower damping or raise stiffness below a damping ratio of 1.8.' }) }
  if (spring.settleMs > 1200) { springOk[2] = false; issues.push({ severity: 'warning', code: 'SPRING_SLOW', message: `Spring takes ${spring.settleMs} ms to settle (recommended limit: 1200 ms).`, fix: 'Raise stiffness or tune damping to settle under 1200 ms.' }) }
  passed += springOk.filter(Boolean).length

  const g = dna.geometry
  const geometry: [boolean, DnaIssue][] = [
    [g.radius >= g.radiusSm, { severity: 'error', code: 'GEOMETRY_RADII', message: `Primary radius (${g.radius} px) is smaller than secondary radius (${g.radiusSm} px).`, fix: 'Set radius >= radiusSm.' }],
    [g.borderWidth >= 0 && g.borderWidth <= 3, { severity: 'error', code: 'GEOMETRY_BORDER', message: `Border width (${g.borderWidth} px) is outside 0–3 px.`, fix: 'Use a border width between 0 and 3 px (typically 1 px).' }],
    [dna.accessibility.minTouchTargetPx >= 36, { severity: 'error', code: 'TOUCH_TARGET', message: `Minimum touch target (${dna.accessibility.minTouchTargetPx} px) is below 36 px.`, fix: 'Set minimum touch target to at least 36 px.' }],
  ]
  for (const [ok, issue] of geometry) { if (ok) passed++; else issues.push(issue) }

  const errors = issues.filter((i) => i.severity === 'error').length
  const warnings = issues.length - errors
  return { valid: errors === 0, summary: { passed, warnings, errors }, contrast, spring, issues }
}

// Exporters

const cssVars = (c: DnaColors, indent = '  ') => [
  ['--bg', c.bg], ['--surface', c.surface], ['--panel', c.panel], ['--sunken', c.sunken], ['--ink', c.ink], ['--muted', c.muted], ['--line', c.line], ['--line-strong', c.lineStrong],
  ['--accent', c.accent], ['--accent-text', c.accentText], ['--accent-ink', c.accentInk], ['--ok', c.ok], ['--bad', c.bad],
].map(([k, v]) => `${indent}${k}: ${v};`).join('\n')
const radiusXs = (dna: DnaConfig) => Math.max(2, Math.round((Number.isFinite(dna.geometry.radiusSm) ? dna.geometry.radiusSm : 8) * 0.6))

const note = (text: string) => text.replace(/\*\/|[<>]|[\r\n]+/g, ' ')

export function toCssTokens(dna: DnaConfig): string {
  const { typography: t, geometry: g } = dna
  const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback)
  return `/* Tacto · ${note(dna.name)} · ${note(dna.tagline)} */
:root {
${cssVars(dna.light)}
  --display: ${t.display};
  --sans: ${t.sans};
  --mono: ${t.mono};
  --r: ${finite(g.radius, 14)}px; --r-sm: ${finite(g.radiusSm, 8)}px; --r-xs: ${radiusXs(dna)}px;
  --border: ${finite(g.borderWidth, 1)}px;
  color-scheme: light;
}

[data-theme='dark'], [data-theme='oscuro'], .dark {
${cssVars(dna.dark)}
  color-scheme: dark;
}
`
}

export function toTailwindTheme(dna: DnaConfig): string {
  // Colors alias the live Tacto runtime tokens so one data-theme flip drives both the installed
  // blocks and the consumer's own utilities; the preset hex stays as a fallback for projects
  // that use the palette without installing the core tokens.
  const names: [string, keyof DnaColors][] = [['bg', 'bg'], ['surface', 'surface'], ['panel', 'panel'], ['sunken', 'sunken'], ['ink', 'ink'], ['muted', 'muted'], ['line', 'line'], ['line-strong', 'lineStrong'], ['accent', 'accent'], ['accent-text', 'accentText'], ['accent-ink', 'accentInk'], ['ok', 'ok'], ['bad', 'bad']]
  const block = (c: DnaColors, indent: string) => names.map(([n, k]) => `${indent}--color-${n}: var(--${n}, ${c[k]});`).join('\n')
  const { typography: t, geometry: g } = dna
  return `@import "tailwindcss";

@theme {
${block(dna.light, '  ')}
  --font-display: var(--display, ${t.display});
  --font-sans: var(--sans, ${t.sans});
  --font-mono: var(--mono, ${t.mono});
  --radius-lg: var(--r, ${g.radius}px);
  --radius-md: var(--r-sm, ${g.radiusSm}px);
  --radius-sm: var(--r-xs, ${radiusXs(dna)}px);
}

[data-theme='dark'], [data-theme='oscuro'], .dark {
${block(dna.dark, '  ')}
}
`
}

export type AgentBlock = { slug: string; name: string; use?: string; avoid?: string; a11y?: string; ai?: string }

export function toAgentContext(dna: DnaConfig, options: { origin?: string; recipeId?: string; blocks?: AgentBlock[]; requiresCore?: boolean } = {}): string {
  const origin = (options.origin ?? DEFAULT_ORIGIN).replace(/\/$/, '')
  const standalone = options.requiresCore === false
  const rules = standalone ? dna.motion.rules.filter((rule) => rule !== PROVIDER_RULE) : dna.motion.rules
  const recipe = LAYOUT_RECIPES.find((r) => r.id === options.recipeId)
  const blocks = options.blocks ?? []
  const spring = analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass)
  const names: [string, keyof DnaColors][] = [['bg', 'bg'], ['surface', 'surface'], ['panel', 'panel'], ['sunken', 'sunken'], ['ink', 'ink'], ['muted', 'muted'], ['line', 'line'], ['line-strong', 'lineStrong'], ['accent', 'accent'], ['accent-text', 'accentText'], ['accent-ink', 'accentInk'], ['ok', 'ok'], ['bad', 'bad']]
  const lines: string[] = [
    `# Design identity: ${note(dna.name)}`, '', `> ${note(dna.tagline)}. ${note(dna.personality)}.`, '',
    '## Tokens', '', '| Variable | Light | Dark |', '| --- | --- | --- |',
    ...names.map(([n, k]) => `| \`--${n}\` | \`${dna.light[k]}\` | \`${dna.dark[k]}\` |`), '',
    `Typography: display ${dna.typography.display.split(',')[0]}, body ${dna.typography.sans.split(',')[0]}, mono ${dna.typography.mono.split(',')[0]}. Radii ${dna.geometry.radius}/${dna.geometry.radiusSm} px, border ${dna.geometry.borderWidth} px, density ${dna.geometry.density}, max width ${dna.geometry.maxWidth} px.`, '',
    '## Motion', '',
    `Spring ${dna.motion.preset}: stiffness ${dna.motion.stiffness}, damping ${dna.motion.damping}, mass ${dna.motion.mass} (damping ratio ${spring.zeta.toFixed(2)}, settles in ${spring.settleMs} ms).`,
    ...rules.map((r) => `- ${r}`), '',
    '## Audio', '', `- ${dna.audio.rule}`, `- Max gain ${dna.audio.maxGain}; pitch ×${dna.audio.pitch}; ${dna.audio.enabledByDefault ? 'enabled' : 'muted'} by default.`, '',
    '## Accessibility', '', `- Target ${dna.accessibility.target}: body text ≥ ${dna.accessibility.minTextContrast}:1, large text ≥ ${dna.accessibility.minLargeContrast}:1, touch targets ≥ ${dna.accessibility.minTouchTargetPx} px.`, '- Use accentText for small accent-colored text.', '',
  ]
  if (recipe) {
    lines.push(`## Layout: ${recipe.name}`, '', recipe.summary, '', `- Grid: \`${recipe.gridSpec}\``, ...recipe.breakpoints.map((b) => `- \`${b.query}\`: ${b.layout}`), ...recipe.compositionRules.map((r) => `- ${r}`), '', 'Avoid:', ...recipe.antiPatterns.map((r) => `- ${r}`), '')
  }
  const slugs = blocks.length ? blocks.map((b) => b.slug) : recipe?.recommendedBlocks ?? dna.recommendedBlocks
  if (blocks.length) {
    lines.push('## Selected blocks', '')
    for (const b of blocks) {
      lines.push(`- **${b.name}** (\`${b.slug}\`)`, ...([['When to use', b.use], ['When not to use', b.avoid], ['Accessibility', b.a11y], ['Notes for agents', b.ai]] as const).filter(([, v]) => v).map(([k, v]) => `  - ${k}: ${v}`))
    }
    lines.push('')
  }
  const setup = standalone
    ? 'These blocks are self-contained. Keep their bundled styles and the MIT notices in `components/tacto/LICENSES.txt`.'
    : 'Wrap your app once in `<FeelProvider>` (`components/tacto/lib/feel.tsx`) and import `components/tacto/blocks.css`.'
  lines.push('## Installation', '', '```bash', `npx shadcn@latest add ${slugs.map((s) => `${origin}/r/${s}.json`).join(' ')}`, '```', '', setup, '',
    '## Avoid', '', ...dna.avoidPatterns.map((p) => `- ${p}`), '')
  return lines.join('\n')
}
