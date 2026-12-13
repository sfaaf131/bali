import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { compileIntentToSpec, compileSpecToFiles } from '../src/platform/compiler.ts'
import { checkConsumer } from './compiler-consumer.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const catalogMeta = () => Object.fromEntries(JSON.parse(readFileSync(join(root, 'public/r/catalog.json'), 'utf8')).items.map((i) => [i.slug, i]))

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.map': 'application/json' }
const ext = (path) => TYPES[Object.keys(TYPES).find((e) => path.endsWith(e))] ?? 'application/octet-stream'

async function buildCompiledApp(spec) {
  const files = compileSpecToFiles(spec, { blockMeta: catalogMeta() })
  let output = null
  await checkConsumer({ spec, files }, 'compiler-defaults', (built) => { output = built.output })
  assert.ok(Array.isArray(output) && output.length > 0, 'the consumer build did not emit assets')
  return { files, output }
}

function wireAssets(page, output) {
  const js = output.filter((o) => o.type === 'chunk')
  const css = output.find((o) => o.type === 'asset' && o.fileName.endsWith('.css'))
  assert.ok(js.some((o) => o.isEntry), 'entry chunk missing')
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${css ? `<link rel="stylesheet" href="/${css.fileName}">` : ''}</head><body><div id="root"></div><script type="module" src="/${js.find((o) => o.isEntry).fileName}"></script></body></html>`
  const bodies = new Map(output.map((o) => [o.fileName, o.type === 'chunk' ? o.code : o.source]))
  return page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: html })
    const body = bodies.get(pathname.slice(1))
    if (body === undefined) return route.fulfill({ status: 204, body: '' })
    return route.fulfill({ contentType: ext(pathname), body })
  })
}

export async function checkCompilerDefaults(browser) {
  const spec = compileIntentToSpec({ prompt: 'consola de despliegues', skin: 'lima', createdAt: '2026-01-01T00:00:00.000Z' })
  const { output } = await buildCompiledApp(spec)
  const h1 = spec.pages[0].h1
  const scenarios = [
    { name: 'defaults without storage', init: null, theme: 'dark', feel: 'snappy', bodyBg: 'rgb(11, 12, 8)', seeded: 0 },
    { name: 'saved preferences outrank defaults', init: "localStorage.setItem('tacto-theme', 'light'); localStorage.setItem('tacto-feel', 'calm')", theme: 'light', feel: 'calm', bodyBg: 'rgb(243, 244, 236)', seeded: 2 },
    { name: 'legacy aliases', init: "localStorage.setItem('tacto-theme', 'claro'); localStorage.setItem('tacto-feel', 'calma')", theme: 'light', feel: 'calm', bodyBg: 'rgb(243, 244, 236)', seeded: 2 },
    { name: 'invalid keys fall back to the design defaults', init: "localStorage.setItem('tacto-theme', 'garbage'); localStorage.setItem('tacto-feel', 'garbage')", theme: 'dark', feel: 'snappy', bodyBg: 'rgb(11, 12, 8)', seeded: 2 },
    { name: 'keys fall back independently', init: "localStorage.setItem('tacto-theme', 'light'); localStorage.setItem('tacto-feel', 'garbage')", theme: 'light', feel: 'snappy', bodyBg: 'rgb(243, 244, 236)', seeded: 2 },
  ]
  for (const item of scenarios) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    page.setDefaultTimeout(8000)
    try {
      await wireAssets(page, output)
      if (item.init) await page.addInitScript(item.init)
      await page.goto('http://compiled.tacto/')
      const heading = page.locator('main.tacto-app h1')
      await heading.waitFor()
      assert.equal(await heading.textContent(), h1, `${item.name}: h1`)
      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        feel: document.documentElement.dataset.feel,
        skin: document.documentElement.dataset.skin,
        darkClass: document.documentElement.classList.contains('dark'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        storage: Object.keys(window.localStorage),
      }))
      assert.equal(state.theme, item.theme, `${item.name}: data-theme`)
      assert.equal(state.darkClass, item.theme === 'dark', `${item.name}: .dark class`)
      assert.equal(state.feel, item.feel, `${item.name}: data-feel`)
      assert.equal(state.skin, 'lima', `${item.name}: data-skin`)
      assert.equal(state.bodyBg, item.bodyBg, `${item.name}: body background`)
      assert.equal(state.storage.length, item.seeded, `${item.name}: mount must not persist defaults (${state.storage})`)
    } finally {
      await page.close()
    }
  }
}
