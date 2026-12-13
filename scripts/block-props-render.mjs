// Worker for block-props.test.mjs: bundles the real TypeScript block sources with rolldown
// (cached by source hash), renders every boundary case with react-dom/server, and prints
// one JSON result per case. Runs isolated because the bundled React scheduler pins a
// MessageChannel that would otherwise keep the test runner's process alive forever.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const sources = ['src/blocks/LineChart.tsx', 'src/blocks/BarChart.tsx', 'src/blocks/RangeSlider.tsx', 'src/blocks/Pagination.tsx', 'src/lib/feel.tsx', 'src/lib/sound.ts']
const key = createHash('sha256').update(sources.map((f) => readFileSync(join(process.cwd(), f), 'utf8')).join()).digest('hex').slice(0, 16)
const cache = join(process.cwd(), 'node_modules/.cache/block-props')
const bundlePath = join(cache, `bundle-${key}.mjs`)
if (!existsSync(bundlePath)) {
  mkdirSync(cache, { recursive: true })
  writeFileSync(join(cache, 'entry.tsx'), `
export { default as LineChart } from '${join(process.cwd(), 'src/blocks/LineChart.tsx')}'
export { default as BarChart } from '${join(process.cwd(), 'src/blocks/BarChart.tsx')}'
export { default as RangeSlider } from '${join(process.cwd(), 'src/blocks/RangeSlider.tsx')}'
export { default as Pagination } from '${join(process.cwd(), 'src/blocks/Pagination.tsx')}'
export { FeelProvider } from '${join(process.cwd(), 'src/lib/feel.tsx')}'
export { renderToString } from 'react-dom/server'
export { createElement } from 'react'
`)
  const { rolldown } = await import('rolldown')
  const bundle = await rolldown({ input: join(cache, 'entry.tsx') })
  const { output } = await bundle.generate({ format: 'esm', inlineDynamicImports: true })
  await bundle.close()
  writeFileSync(bundlePath, output[0].code)
}
const kit = await import(bundlePath)
const render = (C, props) => kit.renderToString(kit.createElement(kit.FeelProvider, null, kit.createElement(C, props)))
const cases = [
  ['LineChart', kit.LineChart, [{ points: 0 }, { points: 1 }, { points: 2 }, { points: 5 }, { points: 30 }, { points: 31 }, { points: -4 }, { points: NaN }, { points: Infinity }]],
  ['BarChart', kit.BarChart, [{ bars: 0 }, { bars: 1 }, { bars: 4 }, { bars: 12 }, { bars: 13 }, { bars: -2 }, { bars: NaN }]],
  ['RangeSlider', kit.RangeSlider, [{ max: 0 }, { max: 1 }, { max: 6 }, { max: 10 }, { max: 0, gap: 5 }, { max: 3, gap: 10 }, { gap: -3 }, { gap: NaN }, { max: NaN }]],
  ['Pagination', kit.Pagination, [{ pages: 0 }, { pages: 1 }, { pages: 9 }, { pages: 10 }, { pages: -3 }, { pages: NaN }]],
]
const results = []
for (const [name, Component, propsList] of cases) {
  for (const props of propsList) {
    const outcome = { name, props }
    try {
      const html = render(Component, props)
      outcome.threw = false
      outcome.nan = html.includes('NaN')
      outcome.infinity = html.includes('Infinity')
    } catch (error) {
      outcome.threw = true
      outcome.error = error instanceof Error ? error.message.slice(0, 200) : String(error)
    }
    results.push(outcome)
  }
}
process.stdout.write(`${JSON.stringify(results)}\n`)
process.exit(0)
