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
      alert: document.body.textContent.includes('Could not load preview.'),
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

async function scenario(name, run, { viewport = { width: 1440, height: 900 }, init, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport, ...(reducedMotion ? { reducedMotion: 'reduce' } : {}) })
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
  await page.goto(`${base}/blocks?q=code`)
  await page.waitForSelector('.catalog-status')
  const names = await page.locator('.masonry a[aria-label]').evaluateAll((e) => e.map((a) => a.getAttribute('aria-label')))
  check('catalog search', names.includes('Open One-time code') && names.includes('Open Code block'), `search results: ${names}`)
  await page.click('.field-clear')
  await page.waitForTimeout(600)
  check('catalog search', (await cards(page)) === slugs.length, 'clear did not restore all blocks')
  await page.fill('.field input', 'zzznomatch')
  await page.waitForSelector('.empty-state')
  await page.click('text=Clear filters')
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
  await page.keyboard.type('code')
  await page.waitForSelector('.palette [role="option"]')
  const paletteHits = await page.evaluate(() => [...document.querySelectorAll('.palette [role="option"]')].map((el) => el.textContent ?? ''))
  check('palette', paletteHits.some((n) => n.includes('One-time code')) && paletteHits.some((n) => n.includes('Code block')), `code search: ${paletteHits.slice(0, 4).join(' | ')}`)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.palette', { state: 'detached' })
  check('palette', await page.evaluate(() => document.activeElement?.classList.contains('search')), 'focus not restored to the search button')

  await page.click('.search')
  await page.waitForSelector('.palette input')
  await page.waitForTimeout(80)
  for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    check('palette focus trap', await page.evaluate(() => Boolean(document.activeElement?.closest('.palette'))), `${key} escaped the modal`)
  }
  await page.keyboard.press('End')
  const endSelected = await page.evaluate(() => document.querySelector('.palette [aria-selected="true"]')?.textContent ?? '')
  check('palette Home/End', endSelected.includes('Changelog'), `End selection: ${endSelected}`)
  await page.keyboard.press('Home')
  const homeSelected = await page.evaluate(() => document.querySelector('.palette [aria-selected="true"]')?.textContent ?? '')
  check('palette Home/End', homeSelected.includes('Prompt box'), `Home selection: ${homeSelected}`)
  await page.keyboard.press('Escape')
})





await scenario('SPA route focus moves to the next page heading', async (page) => {
  await page.goto(base)
  await page.waitForSelector('.hero-actions a')
  await page.click('.hero-actions a:text-is("Explore blocks")')
  await page.waitForSelector('h1:text-is("Interactive blocks")')
  await page.waitForFunction(() => document.activeElement?.tagName === 'H1')
  check('route focus', await page.evaluate(() => document.activeElement?.textContent === 'Interactive blocks'), `focused: ${await page.evaluate(() => document.activeElement?.textContent ?? 'none')}`)
})


await scenario('SPA route focus reaches the first block-page heading', async (page) => {
  await page.goto(`${base}/blocks`)
  await page.waitForSelector('.card .card-name')
  const name = await page.locator('.card .card-name').first().textContent()
  await page.locator('.card').first().hover()
  await page.waitForTimeout(280)
  await page.locator('.card .card-name').first().click()
  await page.waitForFunction(() => document.activeElement?.tagName === 'H1')
  check('block route focus', await page.evaluate(() => document.activeElement?.classList.contains('sr-only')), `focused: ${await page.evaluate(() => document.activeElement?.className ?? 'none')}`)
  check('block route focus', await page.evaluate(() => document.activeElement === document.querySelector('.block-page > h1')), `unexpected h1 for ${name}`)
})

await scenario('prompt box model menu keyboard interaction', async (page) => {
  await page.goto(`${base}/b/prompt-box`)
  await page.waitForSelector('.tb-prompt')
  await page.click('.tb-prompt-model > button')
  await page.waitForSelector('.tb-menu')
  check('prompt menu', await page.evaluate(() => document.activeElement?.getAttribute('aria-checked') === 'true'), 'selected model did not receive initial focus')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  check('prompt menu', await page.evaluate(() => document.activeElement?.classList.contains('tb-ghost') && document.activeElement?.getAttribute('aria-expanded') === 'false'), 'Escape did not restore trigger focus and collapse state')
  await page.waitForSelector('.tb-menu', { state: 'detached' })
})


await scenario('dropdown menu keyboard interaction', async (page) => {
  await page.goto(`${base}/b/dropdown-menu`)
  await page.waitForSelector('.tb-dd')
  await page.click('.tb-dd .tb-icon-btn')
  await page.waitForSelector('.tb-dd [role="menuitem"]')
  check('dropdown menu', await page.evaluate(() => document.activeElement?.textContent?.includes('Rename')), 'first menu item did not receive focus')
  await page.keyboard.press('End')
  check('dropdown menu', await page.evaluate(() => document.activeElement?.textContent?.includes('Delete')), 'End did not focus Delete')
  await page.keyboard.press('Backspace')
  await page.waitForSelector('.tb-dd [role="menu"]', { state: 'detached' })
  check('dropdown menu', await page.evaluate(() => document.activeElement?.classList.contains('tb-icon-btn') && document.querySelector('.tb-dd > span')?.textContent === 'Delete'), 'Backspace did not run Delete and restore focus')
})

await scenario('model picker keyboard interaction', async (page) => {
  await page.goto(`${base}/b/model-picker`)
  await page.waitForSelector('.tb-model')
  await page.click('.tb-model-trigger')
  await page.waitForSelector('.tb-model [role="option"]')
  check('model picker', await page.evaluate(() => document.activeElement?.textContent?.includes('Balanced')), 'selected option did not receive focus')
  await page.keyboard.press('ArrowDown')
  check('model picker', await page.evaluate(() => document.activeElement?.textContent?.includes('Deep')), 'ArrowDown did not move to Deep')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.tb-model [role="listbox"]', { state: 'detached' })
  check('model picker', await page.evaluate(() => document.activeElement?.classList.contains('tb-model-trigger') && document.activeElement?.textContent?.includes('Deep')), 'Enter did not select Deep and restore focus')
})

await scenario('bottom sheet keyboard containment', async (page) => {
  await page.goto(`${base}/b/drawer`)
  await page.waitForSelector('.tb-drawer-host > .tb-btn')
  await page.click('.tb-drawer-host > .tb-btn')
  await page.waitForSelector('.tb-drawer')
  check('bottom sheet', await page.evaluate(() => document.activeElement?.textContent?.includes('Share session')), 'first action did not receive focus')
  await page.keyboard.press('Shift+Tab')
  check('bottom sheet', await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Close sheet'), 'Shift+Tab did not wrap to the close grip')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.tb-drawer', { state: 'detached' })
  check('bottom sheet', await page.evaluate(() => document.activeElement?.classList.contains('tb-btn')), 'Escape did not restore focus to the trigger')
})

await scenario('testimonials expose explicit pause control and sample attribution', async (page) => {
  await page.goto(`${base}/b/section-testimonials`)
  await page.waitForSelector('.tb-quote-toggle')
  check('testimonials', await page.evaluate(() => document.querySelector('.tb-quote')?.textContent?.includes('Sample attribution') && document.querySelector('.tb-quote-toggle')?.getAttribute('aria-label')?.includes('Pause')), 'missing honest sample copy or pause control')
  await page.click('.tb-quote-toggle')
  check('testimonials', await page.evaluate(() => document.querySelector('.tb-quote-toggle')?.getAttribute('aria-pressed') === 'true'), 'pause control did not toggle')
})

await scenario('mobile navigation closes on the active route', async (page) => {
  await page.goto(`${base}/blocks`)
  await page.waitForSelector('.nav-toggle')
  await page.click('.nav-toggle')
  await page.waitForSelector('.mobile-nav')
  await page.click('.mobile-nav a:text-is("Blocks")')
  await page.waitForSelector('.mobile-nav', { state: 'detached' })
  check('mobile navigation', await page.evaluate(() => location.pathname === '/blocks' && !document.querySelector('.mobile-nav')), 'menu did not close on the active route')
}, { viewport: { width: 390, height: 844 } })

await scenario('mobile navigation contains keyboard focus', async (page) => {
  await page.goto(`${base}/`)
  await page.waitForSelector('.nav-toggle')
  await page.click('.nav-toggle')
  await page.waitForSelector('.mobile-nav')
  const read = () => page.evaluate(() => ({ cls: document.activeElement?.className ?? '', text: document.activeElement?.textContent ?? '' }))
  check('mobile focus', (await read()).text === 'Blocks', 'opening the menu did not focus the first link')
  await page.keyboard.press('Shift+Tab')
  check('mobile focus', (await read()).cls.includes('nav-toggle'), 'Shift+Tab did not wrap to the menu toggle')
  await page.keyboard.press('Tab')
  check('mobile focus', (await read()).text === 'Blocks', 'Tab did not wrap back to the first navigation link')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  check('mobile focus', (await read()).cls.includes('nav-toggle'), 'Tab did not contain focus within the menu controls')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.mobile-nav', { state: 'detached' })
  check('mobile focus', (await read()).cls.includes('nav-toggle'), 'Escape did not restore focus to the menu toggle')
}, { viewport: { width: 390, height: 844 } })

await scenario('reduced motion freezes CSS animations', async (page) => {
  await page.goto(`${base}/b/prompt-box`)
  await page.waitForSelector('.bench-bar')
  const animations = await page.evaluate(() => [...document.querySelectorAll('body *')].map((el) => getComputedStyle(el).animationName).filter((name) => name !== 'none'))
  check('reduced motion', animations.length === 0, `active CSS animations: ${animations.slice(0, 8).join(', ')}`)
}, { viewport: { width: 1440, height: 900 }, reducedMotion: true })

await scenario('legacy dark storage boots without a light flash', async (page) => {
  await page.goto(`${base}/`)
  await page.waitForSelector('h1')
  const boot = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, dark: document.documentElement.classList.contains('dark') }))
  check('legacy dark boot', boot.theme === 'dark' && boot.dark === true, JSON.stringify(boot))
}, { init: `localStorage.setItem('tacto-theme', 'dark')` })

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
  check('corrupted storage', attrs.feel === 'elastic' && attrs.theme === 'light' && attrs.skin === 'tacto', JSON.stringify(attrs))
}, { init: () => { for (const k of ['tacto-feel', 'tacto-theme', 'tacto-skin']) localStorage.setItem(k, 'bogus') } })

for (const theme of ['light', 'dark']) {
  for (const route of ['/', '/blocks', '/b/prompt-box', '/b/context-meter', '/b/border-beam', '/docs', '/changelog']) {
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
