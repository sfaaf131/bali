import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { splitLines, tokenize } from '../src/lib/highlight.ts'
import { DNA_PRESETS, LAYOUT_RECIPES, analyzeSpring, contrastRatio, parseDnaOverride, toAgentContext, toCssTokens, toDtcgColor, toDtcgJson, toTailwindTheme, validateDna } from '../src/lib/dna.ts'
import { MODEL_CATALOG, REFERENCE_USAGE, estimateCostUsd, runBoundedRepairLoop, selectModel } from '../src/platform/ai-engine.ts'
import { getVolume, isMuted, play, quiet, setMuted, setVolume, soundNames } from '../src/lib/sound.ts'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const roundTrip = (src) => tokenize(src).map((t) => t.text).join('')

test('highlighter is lossless', () => {
  const samples = [
    `import { useState } from 'react'\n\nexport default function App({ n = 42 }) {\n  // comentario\n  const re = a / b / c\n  return <Button label="hi" count={3.14}>{\`x\${n}\`}</Button>\n}\n`,
    '/* a\nb\nc */\nconst x = 1 // fin',
    '<script>alert("x")</script><img src=x onerror=alert(1)>',
    '',
  ]
  for (const src of samples) assert.equal(roundTrip(src), src)
})

test('multiline tokens split into rows keeping their class', () => {
  const comment = splitLines(tokenize('/* a\nb\nc */'))
  assert.equal(comment.length, 3)
  for (const row of comment) assert.ok(row.length > 0 && row.every((t) => t.cls === 'c'))
  const template = splitLines(tokenize('`uno\ndos\ntres`'))
  assert.equal(template.length, 3)
  for (const row of template) assert.ok(row.every((t) => t.cls === 's'))
  const gaps = splitLines(tokenize('a\n\nb'))
  assert.equal(gaps.length, 3)
  assert.deepEqual(gaps[1], [])
})

test('highlighter classifies keywords, numbers, strings and JSX tags', () => {
  const cls = (src, text) => tokenize(src).find((t) => t.text === text)?.cls
  assert.equal(cls('const a = 1', 'const'), 'k')
  assert.equal(cls('return 1', 'return'), 'k')
  assert.equal(cls('x = 42', '42'), 'n')
  assert.equal(cls('x = 3.14', '3.14'), 'n')
  assert.equal(cls("x = 'hi'", "'hi'"), 's')
  assert.equal(cls('<Button a={1} />', '<Button'), 't')
})

test('sound engine is safe without browser APIs and clamps volume', () => {
  assert.equal(typeof window, 'undefined')
  for (const [input, expected] of [[0, 0], [-1, 0], [2, 1], [Number.NaN, 0.5], [0.75, 0.75]]) {
    setVolume(input)
    assert.equal(getVolume(), expected, `setVolume(${input})`)
  }
  setMuted(true); assert.equal(isMuted(), true)
  setMuted(false); assert.equal(isMuted(), false)
  setMuted(true); assert.doesNotThrow(() => play('tick'))
  setMuted(false)
  setVolume(0); assert.doesNotThrow(() => play('tick'))
  setVolume(0.5); assert.doesNotThrow(() => play('tick'))
})

test('quiet rethrows and restores sound', () => {
  assert.throws(() => quiet(() => { throw new Error('boom') }), /boom/)
  assert.doesNotThrow(() => play('tick'))
  let ran = false
  quiet(() => { ran = true })
  assert.ok(ran)
})

test('sound names are the expected ten', () => {
  assert.deepEqual(soundNames.toSorted(), ['drop', 'error', 'lift', 'off', 'on', 'pop', 'send', 'success', 'tick', 'whoosh'])
  assert.ok(!soundNames.includes('tic'))
})

const catalog = ['index', 'more', 'more2'].map((name) => read(`src/blocks/${name}.ts`))

test('catalog has no pro tier blocks', () => {
  for (const src of [...catalog, read('src/blocks/bencho.ts')]) assert.doesNotMatch(src, /tier:\s*'pro'/)
})

test('every catalog block points to an existing source file', () => {
  const own = catalog.flatMap((src) => [...src.matchAll(/\bfile:\s*'(\w+)'/g)].map(([, file]) => file))
  assert.ok(own.length > 0)
  for (const file of own) assert.ok(existsSync(new URL(`../src/blocks/${file}.tsx`, import.meta.url)), file)
  const vendored = [...read('src/blocks/bencho.ts').matchAll(/^\s*\['([\w-]+)',\s*'(\w+)'/gm)]
  assert.equal(vendored.length, 43)
  for (const [, slug, file] of vendored) assert.ok(existsSync(new URL(`../src/vendor/bencho/${slug}/${file}.tsx`, import.meta.url)), `${slug}/${file}`)
})

test('control definitions have sane ranges', () => {
  const str = "'(?:[^'\\\\]|\\\\.)*'"
  const control = new RegExp(`\\bc\\(${str},\\s*${str},\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+)`, 'g')
  let count = 0
  for (const src of catalog) {
    for (const [whole, min, max, step, value] of src.matchAll(control)) {
      const [lo, hi, st, v] = [min, max, step, value].map(Number)
      assert.ok(lo < hi && st > 0 && lo <= v && v <= hi, whole)
      count++
    }
  }
  assert.ok(count > 50)
})

test('block sounds are valid sound names', () => {
  const used = catalog.flatMap((src) => [...src.matchAll(/\bsounds:\s*\[([^\]]*)\]/g)].flatMap(([, list]) => [...list.matchAll(/'([\w-]+)'/g)].map(([, name]) => name)))
  assert.ok(used.length > 0)
  for (const name of used) assert.ok(soundNames.includes(name), name)
})

test('CI workflow runs the release gates', () => {
  const ci = read('.github/workflows/ci.yml')
  for (const command of ['npm run registry', 'npm test', 'npm run lint', 'npm run build']) assert.ok(ci.includes(command), command)
})

test('open-source maintainer files are present', () => {
  for (const file of ['README.md', 'AGENTS.md', 'LICENSE', 'CONTRIBUTING.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', '.github/PULL_REQUEST_TEMPLATE.md', '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/block_request.yml', '.github/ISSUE_TEMPLATE/config.yml']) {
    assert.ok(read(file).trim().length > 0, file)
  }
})

test('vite never inlines assets, so strict font-src CSP is not broken by data: URIs', () => {
  assert.match(read('vite.config.ts'), /assetsInlineLimit:\s*0\b/)
  assert.match(read('vercel.json'), /font-src 'self'[;"]/)
})

test('contrastRatio follows WCAG', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01)
  assert.equal(contrastRatio('#12a066', '#f4f2ec'), contrastRatio('#f4f2ec', '#12a066'))
  assert.ok(Number.isNaN(contrastRatio('rojo', '#ffffff')))
  assert.ok(Number.isNaN(contrastRatio('#fff', '#ffffff')))
})

test('every built-in DNA preset is accessible and physically stable', () => {
  assert.deepEqual(Object.keys(DNA_PRESETS), ['tacto', 'cobalto', 'bosque', 'chicle', 'lima'])
  for (const preset of Object.values(DNA_PRESETS)) {
    const result = validateDna(preset)
    assert.equal(result.summary.errors, 0, `${preset.id}: ${result.issues.map((i) => i.message).join(' ')}`)
    assert.equal(result.valid, true)
    assert.equal(result.contrast.length, 18)
    assert.ok(result.contrast.every((c) => c.pass), preset.id)
  }
})

test('validateDna catches intentional defects', () => {
  const base = DNA_PRESETS.tacto
  const faint = validateDna({ ...base, light: { ...base.light, bg: '#ffffff', sunken: '#ffffff', muted: '#d0d0d0' } })
  const contrast = faint.issues.find((i) => i.code === 'CONTRAST_MUTED_BG')
  assert.equal(contrast?.severity, 'error')
  assert.match(contrast.message, /1\.\d\d:1/)
  assert.ok(contrast.fix.length > 0)
  assert.equal(faint.valid, false)
  const bouncy = validateDna({ ...base, motion: { ...base.motion, stiffness: 600, damping: 4, mass: 1 } })
  assert.ok(bouncy.spring.zeta < 0.25)
  assert.ok(bouncy.issues.some((i) => i.code === 'SPRING_UNDERDAMPED'))
  const inverted = validateDna({ ...base, geometry: { ...base.geometry, radius: 6, radiusSm: 14 } })
  assert.equal(inverted.issues.find((i) => i.code === 'GEOMETRY_RADII')?.severity, 'error')
  assert.equal(inverted.valid, false)
})

test('analyzeSpring reports the real mechanics', () => {
  const elastic = analyzeSpring(430, 17, 1)
  assert.ok(Math.abs(elastic.zeta - 17 / (2 * Math.sqrt(430))) < 1e-9)
  assert.equal(elastic.regime, 'subamortiguado')
  assert.ok(elastic.settleMs > 0 && elastic.settleMs < 1200 && elastic.overshootPct > 0)
  assert.equal(analyzeSpring(190, 28, 1).regime, 'crítico')
  assert.equal(analyzeSpring(190, 40, 1).regime, 'sobreamortiguado')
})

test('parseDnaOverride clamps numbers and rejects malformed colors', () => {
  const dna = parseDnaOverride({ base: 'cobalto', light: { accent: 'rojo', ink: '#ABCDEF' }, motion: { stiffness: 99999, damping: -5, mass: Number.NaN }, geometry: { radius: 500 }, audio: { pitch: 9 } })
  assert.equal(dna.light.accent, DNA_PRESETS.cobalto.light.accent)
  assert.equal(dna.light.ink, '#abcdef')
  assert.equal(dna.motion.stiffness, 1000)
  assert.equal(dna.motion.damping, 4)
  assert.equal(dna.motion.mass, DNA_PRESETS.cobalto.motion.mass)
  assert.equal(dna.motion.preset, 'personalizado')
  assert.equal(dna.geometry.radius, 32)
  assert.equal(dna.audio.pitch, 1.8)
  assert.equal(parseDnaOverride(undefined).id, 'tacto')
})

test('DNA exporters produce complete output', () => {
  const dna = DNA_PRESETS.lima
  const json = toDtcgJson(dna)
  assert.equal(json.$schema, 'https://www.designtokens.org/tr/2025.10/format/')
  assert.deepEqual(json.color.dark.accent.$value, { colorSpace: 'srgb', components: toDtcgColor(dna.dark.accent).components, hex: dna.dark.accent })
  assert.deepEqual(toDtcgColor('#FF0000'), { colorSpace: 'srgb', components: [1, 0, 0], hex: '#ff0000' })
  assert.deepEqual(toDtcgColor('#7aa800').components, [0.4784, 0.6588, 0])
  assert.deepEqual(json.dimension.radiusSm.$value, { value: 8, unit: 'px' })
  assert.equal(json['$extensions']['dev.tacto'].id, 'lima')
  const css = toCssTokens(dna)
  assert.match(css, /:root \{[\s\S]*--accent-text: #466600;[\s\S]*\}/)
  assert.match(css, /\[data-theme='oscuro'\] \{[\s\S]*--bg: #0b0c08;/)
  const tailwind = toTailwindTheme(dna)
  assert.match(tailwind, /@theme \{[\s\S]*--color-accent: #7aa800;[\s\S]*--radius-lg: 14px;/)
  const brief = toAgentContext(dna, { origin: 'https://ejemplo.dev', recipeId: 'agent-console', blocks: [{ slug: 'morph-pill', name: 'Píldora de estado', use: 'Estado del agente', avoid: 'Procesos sin pasos' }] })
  for (const part of ['# Identidad de diseño: Lima', '## Tokens', '## Movimiento', '## Disposición: Consola de agente', 'Píldora de estado', 'npx shadcn@latest add https://ejemplo.dev/r/morph-pill.json', '## Evita']) assert.ok(brief.includes(part), part)
  assert.ok(!/\n## [^\n]+\n\n(?=##)/.test(brief))
})

test('layout recipes only reference real blocks', () => {
  const real = new Set(JSON.parse(read('public/r/registry.json')).items.map(({ name }) => name))
  assert.equal(LAYOUT_RECIPES.length, 5)
  for (const recipe of LAYOUT_RECIPES) {
    assert.ok(recipe.recommendedBlocks.length > 0)
    for (const slug of recipe.recommendedBlocks) assert.ok(real.has(slug), `${recipe.id}: ${slug}`)
  }
  for (const preset of Object.values(DNA_PRESETS)) for (const slug of preset.recommendedBlocks) assert.ok(real.has(slug), `${preset.id}: ${slug}`)
})

test('selectModel routes tasks to the cheapest capable model', () => {
  assert.equal(selectModel({ kind: 'deterministic-check' }), null)
  assert.equal(selectModel({ kind: 'component-customize' }).id, 'gemini-2.5-flash-lite')
  assert.equal(selectModel({ kind: 'layout-draft', requiresVision: true }).id, 'gemini-2.5-flash-lite')
  assert.equal(selectModel({ kind: 'visual-critique' }).capabilities.includes('vision'), true)
  assert.equal(selectModel({ kind: 'component-customize', allowFrontier: true }).tier, 'economy')
  assert.equal(selectModel({ kind: 'complex-architecture' }).id, 'gemini-3.1-flash-lite')
  assert.equal(selectModel({ kind: 'complex-architecture', allowFrontier: true }).id, 'gemini-4-neon')
  assert.equal(selectModel({ kind: 'complex-architecture', allowFrontier: true, maxCostPerCallUsd: 0.01 }).tier, 'balanced')
  assert.equal(selectModel({ kind: 'layout-draft', maxCostPerCallUsd: 0.0001 }), null)
  assert.ok(MODEL_CATALOG.every((m) => m.inputUsd > m.cachedInputUsd))
})

test('estimateCostUsd computes exact USD', () => {
  assert.ok(Math.abs(estimateCostUsd('gemini-2.5-flash-lite', { inputTokens: 1_000_000, cachedInputTokens: 1_000_000, outputTokens: 1_000_000 }) - 0.51) < 1e-9)
  assert.ok(Math.abs(estimateCostUsd('gemini-4-neon', { inputTokens: 1000, outputTokens: 2000 }) - 0.033) < 1e-9)
  const reference = MODEL_CATALOG.map((m) => estimateCostUsd(m.id, REFERENCE_USAGE))
  assert.ok(Math.min(...reference) > 0.001 && Math.max(...reference) < 0.05)
  assert.throws(() => estimateCostUsd('no-existe', { inputTokens: 1, outputTokens: 1 }), /desconocido/)
  assert.throws(() => estimateCostUsd('gemini-4-neon', { inputTokens: -1, outputTokens: 1 }), /no negativos/)
})

test('runBoundedRepairLoop is honest and bounded', async () => {
  const inspect = (n) => ({ errors: n })
  assert.deepEqual(await runBoundedRepairLoop({ initialArtifact: 0, inspect }), { status: 'passed', iterations: 0, spentUsd: 0, artifact: 0, finalInspection: { errors: 0 } })
  const none = await runBoundedRepairLoop({ initialArtifact: 3, inspect })
  assert.deepEqual([none.status, none.iterations, none.spentUsd, none.artifact], ['unconfigured', 0, 0, 3])
  assert.equal(none.finalInspection.errors, 3)
  const fixed = await runBoundedRepairLoop({ initialArtifact: 3, inspect, repair: (n) => ({ artifact: n - 3, costUsd: 0.004 }) })
  assert.deepEqual([fixed.status, fixed.iterations, fixed.artifact], ['passed', 1, 0])
  assert.ok(Math.abs(fixed.spentUsd - 0.004) < 1e-12)
  const converge = await runBoundedRepairLoop({ initialArtifact: 4, inspect, repair: (n) => ({ artifact: n - 2, costUsd: 0.003 }) })
  assert.deepEqual([converge.status, converge.iterations, converge.artifact], ['passed', 2, 0])
  const stalled = await runBoundedRepairLoop({ initialArtifact: 3, inspect, repair: (n) => ({ artifact: n, costUsd: 0.002 }), maxIterations: 5 })
  assert.deepEqual([stalled.status, stalled.iterations], ['stalled', 1])
  const broke = await runBoundedRepairLoop({ initialArtifact: 5, inspect, repair: (n) => ({ artifact: n - 1, costUsd: 0.06 }), maxIterations: 5 })
  assert.deepEqual([broke.status, broke.iterations, broke.artifact], ['budget-exceeded', 1, 4])
  const capped = await runBoundedRepairLoop({ initialArtifact: 9, inspect, repair: (n) => ({ artifact: n - 1, costUsd: 0.001 }), maxIterations: 2 })
  assert.deepEqual([capped.status, capped.iterations, capped.artifact], ['max-iterations', 2, 7])
})
