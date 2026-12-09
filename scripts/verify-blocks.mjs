import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium } from 'playwright'

const base = (process.env.TACTO_BASE_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '')
const origin = new URL(base).origin
const slugs = JSON.parse(readFileSync(new URL('../public/r/registry.json', import.meta.url), 'utf8')).items.map(({ name }) => name)
const failures = []
const fail = (where, what) => { failures.push(`${where}: ${what}`); console.error(`FAIL ${where}: ${what}`) }
const check = (where, ok, what) => { if (!ok) fail(where, what) }

function watch(page) {
  const seen = { pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], externalRequests: [] }
  page.on('pageerror', (e) => seen.pageErrors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') seen.consoleErrors.push(m.text()) })
  page.on('requestfailed', (r) => seen.failedRequests.push(`${r.url()} ${r.failure()?.errorText ?? ''}`))
  page.on('response', (r) => { if (r.status() >= 400) seen.badResponses.push(`${r.status()} ${r.url()}`) })
  page.on('request', (r) => { const url = r.url(); if (!/^(data|blob):/.test(url) && new URL(url).origin !== origin) seen.externalRequests.push(url) })
  return seen
}
const report = (where, seen) => { for (const [k, v] of Object.entries(seen)) check(where, v.length === 0, `${k}: ${v.join(' | ')}`) }

const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const newPage = async (context) => { const page = await context.newPage(); return [page, watch(page)] }

for (let i = 0; i < slugs.length; i += 20) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  for (const slug of slugs.slice(i, i + 20)) {
    const [page, seen] = await newPage(context)
    const where = `/b/${slug}`
    await page.goto(`${base}${where}`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => (document.querySelector('.stage-frame > div')?.children.length ?? 0) > 0, null, { timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(450)
    const dom = await page.evaluate(() => ({
      alert: document.body.textContent.includes('No se pudo cargar la vista previa.'),
      empty: (document.querySelector('.stage-frame > div')?.children.length ?? 0) === 0,
      images: [...document.querySelectorAll('.stage img')].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src),
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    }))
    report(where, seen)
    check(where, !dom.alert, 'PreviewBoundary alert')
    check(where, !dom.empty, 'empty stage')
    check(where, dom.images.length === 0, `broken images ${dom.images.join(', ')}`)
    check(where, !dom.overflow, 'horizontal overflow')
    await page.close()
  }
  check('cookies', (await context.cookies()).length === 0, 'the site set cookies')
  await context.close()
}
console.log(`blocks: ${slugs.length} pages checked`)

async function scenario(name, run, { viewport = { width: 1440, height: 900 }, init } = {}) {
  const context = await browser.newContext({ viewport })
  if (init) await context.addInitScript(init)
  const [page, seen] = await newPage(context)
  try { await run(page) } catch (e) { fail(name, e.message) }
  report(name, { pageErrors: seen.pageErrors, consoleErrors: seen.consoleErrors })
  check('cookies', (await context.cookies()).length === 0, 'the site set cookies')
  await context.close()
  console.log(`scenario: ${name}`)
}
const cards = (page) => page.locator('.masonry .card').count()

await scenario('catalog search', async (page) => {
  await page.goto(`${base}/bloques?q=codigo`)
  await page.waitForSelector('.catalog-status')
  const names = await page.locator('.masonry a[aria-label]').evaluateAll((e) => e.map((a) => a.getAttribute('aria-label')))
  check('catalog search', names.includes('Abrir Código de un solo uso') && names.includes('Abrir Bloque de código'), `accent search results: ${names}`)
  await page.click('.field-clear')
  await page.waitForTimeout(600)
  check('catalog search', (await cards(page)) === slugs.length, 'clear did not restore all blocks')
  await page.fill('.field input', 'zzznomatch')
  await page.waitForSelector('.empty-state')
  await page.click('text=Limpiar filtros')
  await page.waitForTimeout(600)
  check('catalog search', (await cards(page)) === slugs.length, 'reset did not restore all blocks')
})

await scenario('palette', async (page) => {
  await page.goto(`${base}/`)
  await page.waitForSelector('.search')
  await page.focus('.search')
  await page.keyboard.press('Control+k')
  await page.waitForSelector('.palette')
  await page.waitForFunction(() => document.activeElement?.closest('.palette'))
  await page.keyboard.type('codigo')
  await page.waitForSelector('.palette [role="option"]')
  const paletteHits = await page.evaluate(() => [...document.querySelectorAll('.palette [role="option"]')].map((el) => el.textContent ?? ''))
  check('palette', paletteHits.some((n) => n.includes('Código de un solo uso')) && paletteHits.some((n) => n.includes('Bloque de código')), `codigo search: ${paletteHits.slice(0, 4).join(' | ')}`)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.palette', { state: 'detached' })
  check('palette', await page.evaluate(() => document.activeElement?.classList.contains('search')), 'focus not restored to the search button')
})

for (const hash of ['#[invalid', '#%ZZ']) {
  await scenario(`docs${hash}`, async (page) => {
    await page.goto(`${base}/docs${hash}`)
    await page.waitForSelector('h1')
  })
}

await scenario('corrupted storage', async (page) => {
  await page.goto(`${base}/b/prompt-box`)
  await page.waitForSelector('.bench-bar')
  const attrs = await page.evaluate(() => ({ feel: document.documentElement.dataset.feel, theme: document.documentElement.dataset.theme, skin: document.documentElement.dataset.skin }))
  check('corrupted storage', attrs.feel === 'elastico' && attrs.theme === 'claro' && attrs.skin === 'tacto', JSON.stringify(attrs))
}, { init: () => { for (const k of ['tacto-feel', 'tacto-theme', 'tacto-skin']) localStorage.setItem(k, 'bogus') } })

for (const theme of ['claro', 'oscuro']) {
  for (const route of ['/', '/bloques', '/b/prompt-box', '/b/context-meter', '/docs']) {
    await scenario(`axe ${theme} ${route}`, async (page) => {
      await page.goto(`${base}${route}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)
      const { violations } = await new AxeBuilder({ page }).analyze()
      for (const v of violations) fail(`axe ${theme} ${route}`, `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
    }, { init: `localStorage.setItem('tacto-theme', '${theme}')` })
  }
}

await browser.close()
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n${failures.map((f) => `- ${f}`).join('\n')}`)
  process.exit(1)
}
console.log('\nverify-blocks: all checks passed')
