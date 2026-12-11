import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium, errors } from 'playwright'
import { ownDefs } from '../src/blocks/own-data.ts'
import { checkHoldButton } from './check-hold-button.mjs'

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

// Runs in the browser; related cards may still be suspended after the main demo mounts.
function previewState({ slug, wait = false }) {
  const host = document.querySelector(`.stage-frame[data-slug="${slug}"] > div`)
  const rendered = (el) => {
    if (getComputedStyle(el).display === 'contents') return [...el.children].some(rendered)
    const rect = el.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
  }
  let state = 'missing'
  if (host) {
    if (host.querySelector(':scope > .center-note [role="alert"]')) state = 'failed'
    else if (host.querySelector(':scope > .preview-wait')) state = 'loading'
    else state = [...host.children].some(rendered) ? 'ready' : 'empty'
  }
  return wait && state !== 'ready' && state !== 'failed' ? false : state
}

async function waitForPreview(page, slug, timeoutMs = 5000) {
  try {
    const result = await page.waitForFunction(previewState, { slug, wait: true }, { timeout: timeoutMs })
    const state = await result.jsonValue()
    await result.dispose()
    if (state !== 'ready') throw new Error(`preview ${slug}: ${state}`)
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error
    const state = await page.evaluate(previewState, { slug })
    throw new Error(`preview ${slug}: timeout (${state})`, { cause: error })
  }
}

const ownSlugs = new Set(ownDefs.map((d) => d.slug))
const checkedForms = new Set()
async function checkHostForm(page, slug) {
  const frame = page.locator(`.stage-frame[data-slug="${slug}"]`)
  if (slug === 'chat-thread') {
    const form = frame.locator('.tb-chat-form')
    await form.evaluate((el) => {
      el.dataset.submits = '0'
      el.addEventListener('submit', (e) => {
        if (e.submitter === el.querySelector('button[type="submit"][aria-label="Send"]')) el.dataset.submits = String(Number(el.dataset.submits) + 1)
        else el.dataset.submits = 'invalid'
      })
    })
    const input = form.getByLabel('Message')
    for (const [i, text] of ['First test message', 'Second test message'].entries()) {
      await input.fill(text)
      if (i === 0) await input.press('Enter')
      else await form.getByRole('button', { name: 'Send' }).click()
      const message = frame.getByRole('log').getByText(text, { exact: true })
      await message.waitFor({ state: 'visible', timeout: 5000 })
      assert.equal(await message.count(), 1)
      assert.equal(await input.inputValue(), '')
      assert.equal(await form.getAttribute('data-submits'), String(i + 1))
    }
    return
  }
  await frame.evaluate((el) => {
    if (el.closest('form') || el.querySelector('form')) throw new Error('Unexpected demo form')
    const form = document.createElement('form')
    form.noValidate = true
    form.dataset.submits = '0'
    form.addEventListener('submit', (event) => { event.preventDefault(); form.dataset.submits = String(Number(form.dataset.submits) + 1) })
    el.before(form)
    form.append(el)
  })
  try {
    await frame.evaluate((el) => {
      const form = el.parentElement
      const probe = document.createElement('button')
      probe.type = 'submit'
      form.append(probe)
      probe.click()
      probe.remove()
      if (form.dataset.submits !== '1') throw new Error('Host form submit control failed')
      form.dataset.submits = '0'
      for (const button of el.querySelectorAll('button')) {
        if (button.form !== form || button.getAttribute('type') !== 'button') throw new Error(`Wrong form ownership/type: ${button.outerHTML.slice(0, 120)}`)
        if (button.disabled) continue
        // Native activation without invoking demo callbacks (e.g. clipboard or file picker).
        const clone = button.cloneNode(false)
        form.append(clone)
        clone.click()
        clone.remove()
      }
    })
    if (slug === 'spring-switch') {
      const button = frame.getByRole('switch').first()
      const initial = await button.getAttribute('aria-checked')
      await button.click()
      assert.notEqual(await button.getAttribute('aria-checked'), initial)
      await button.press('Space')
      assert.equal(await button.getAttribute('aria-checked'), initial)
    } else if (slug === 'slide-tabs') {
      const diff = frame.getByRole('tab', { name: 'Diff' })
      await diff.click()
      assert.equal(await diff.getAttribute('aria-selected'), 'true')
    } else if (slug === 'prompt-box') {
      const button = (name) => frame.getByRole('button', { name, exact: true })
      await button('Attach file').click()
      await button('Remove file').click()
      await button('Remove file').waitFor({ state: 'detached' })
      const model = frame.locator('.tb-prompt-model > button')
      await model.click()
      await frame.getByRole('menuitemradio', { name: 'Deep' }).click()
      assert.match(await model.innerText(), /Deep/)
      await frame.getByRole('textbox', { name: 'Prompt' }).fill('Test prompt')
      await button('Send').click()
      assert.equal(await frame.locator('.tb-prompt').getAttribute('data-busy'), 'true')
      await button('Stop').click()
      assert.equal(await frame.locator('.tb-prompt').getAttribute('data-busy'), 'false')
    }
    assert.equal(await frame.evaluate((el) => el.parentElement.dataset.submits), '0', slug)
  } finally {
    await frame.evaluate((el) => el.parentElement.replaceWith(el))
  }
}

for (let i = 0; i < slugs.length; i += 20) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  for (const slug of slugs.slice(i, i + 20)) {
    const [page, seen] = await newPage(context)
    const where = `/b/${slug}`
    try {
      await page.goto(`${base}${where}`, { waitUntil: 'domcontentloaded' })
      await waitForPreview(page, slug)
      await page.waitForTimeout(450) // 350 on mobile, only settling after readiness
      assert.equal(await page.evaluate(previewState, { slug }), 'ready', 'preview changed before measurement')
      const dom = await page.evaluate(() => ({
        alert: document.body.textContent.includes('Could not load preview.'),
        images: [...document.querySelectorAll('.stage img')].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      }))
      check(where, !dom.alert, 'PreviewBoundary alert')
      check(where, dom.images.length === 0, `broken images ${dom.images.join(', ')}`)
      check(where, !dom.overflow, 'horizontal overflow')
      if (ownSlugs.has(slug)) {
        await checkHostForm(page, slug)
        checkedForms.add(slug)
      }
    } catch (error) {
      fail(where, error.message)
    } finally {
      report(where, seen)
      await page.close()
    }
  }
  check('cookies', (await context.cookies()).length === 0, 'the site set cookies')
  await context.close()
}
console.log(`blocks: ${slugs.length} pages checked`)
const missingForms = [...ownSlugs].filter((slug) => !checkedForms.has(slug))
check('forms', missingForms.length === 0, `missing checks: ${missingForms.join(', ')}`)
if (!missingForms.length) {
  const internal = Number(checkedForms.has('chat-thread'))
  console.log(`forms: ${checkedForms.size - internal} hosted, ${internal} internal`)
}

for (let i = 0; i < slugs.length; i += 20) {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true })
  for (const slug of slugs.slice(i, i + 20)) {
    const [page, seen] = await newPage(context)
    const where = `/b/${slug} mobile`
    try {
      await page.goto(`${base}/b/${slug}`, { waitUntil: 'domcontentloaded' })
      await waitForPreview(page, slug)
      await page.waitForTimeout(350)
      assert.equal(await page.evaluate(previewState, { slug }), 'ready', 'preview changed before measurement')
      const dom = await page.evaluate(() => {
        const frame = document.querySelector('.stage-frame')?.getBoundingClientRect()
        const child = document.querySelector('.stage-frame > div > *')?.getBoundingClientRect()
        return {
          documentOverflow: document.documentElement.scrollWidth > window.innerWidth,
          frameOutside: frame ? frame.left < -1 || frame.right > window.innerWidth + 1 : true,
          childOutside: child ? child.left < -1 || child.right > window.innerWidth + 1 : true,
        }
      })
      check(where, !dom.documentOverflow, 'document horizontal overflow')
      check(where, !dom.frameOutside, 'stage frame escapes the viewport')
      check(where, !dom.childOutside, 'block preview escapes the viewport')
    } catch (error) {
      fail(where, error.message)
    } finally {
      report(where, seen)
      await page.close()
    }
  }
  check('cookies', (await context.cookies()).length === 0, 'the site set cookies')
  await context.close()
}
console.log(`blocks: ${slugs.length} mobile viewport pages checked`)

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

await scenario('preview readiness contract', async (page) => {
  const spinner = '<span class="preview-wait" role="status" aria-label="Loading block" style="display:block;height:24px"></span>'
  const mount = (inner) => page.setContent(`<div class="stage-frame" data-slug="fixture"><div>${inner}</div></div><aside><button>Related</button>${spinner}</aside>`)
  await mount(spinner + '<button>Previous</button>')
  await assert.rejects(waitForPreview(page, 'fixture', 250), /preview fixture: timeout \(loading\)/)
  await assert.rejects(waitForPreview(page, 'other', 250), /preview other: timeout \(missing\)/)
  await mount('')
  await assert.rejects(waitForPreview(page, 'fixture', 250), /preview fixture: timeout \(empty\)/)
  await mount('<div class="center-note"><p role="alert">Could not load preview.</p><button>Retry</button></div>')
  await assert.rejects(waitForPreview(page, 'fixture'), /preview fixture: failed/)
  await mount(spinner)
  assert.equal(await page.evaluate(previewState, { slug: 'fixture' }), 'loading')
  await page.evaluate(() => { requestAnimationFrame(() => {
    document.querySelector('.stage-frame > div').innerHTML = '<div style="display:contents"><button>Ready</button><span role="status">Info</span><span role="alert">Demo alert</span></div>'
  }) })
  await waitForPreview(page, 'fixture')
  assert.equal(await page.locator('.stage-frame button').textContent(), 'Ready')
  assert.equal(await page.evaluate(previewState, { slug: 'fixture' }), 'ready')
})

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

await scenario('date picker grid keyboard interaction', async (page) => {
  await page.goto(`${base}/b/date-picker`)
  await page.waitForSelector('.tb-date-grid button')
  check('date picker', await page.evaluate(() => document.querySelectorAll('.tb-date-grid button[tabindex="0"]').length === 1), 'calendar does not use exactly one tab stop')
  const first = await page.evaluate(() => document.querySelector('.tb-date-grid button[tabindex="0"]')?.textContent ?? '')
  await page.locator('.tb-date-grid button[tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(60)
  const next = await page.evaluate(() => document.activeElement?.textContent ?? '')
  check('date picker', first !== next, `ArrowRight focus did not move: ${first}`)
  const month = await page.locator('.tb-date header strong').textContent()
  await page.keyboard.press('PageDown')
  await page.waitForTimeout(300)
  const nextMonth = await page.locator('.tb-date header strong').last().textContent()
  check('date picker', month !== nextMonth, `PageDown did not change month: ${month}`)
})

await scenario('file tree keyboard interaction', async (page) => {
  await page.goto(`${base}/b/file-tree`)
  await page.waitForSelector('.tb-tree [role="treeitem"]')
  check('file tree', await page.evaluate(() => document.querySelectorAll('.tb-tree [role="treeitem"][tabindex="0"]').length === 1), 'tree does not use exactly one tab stop')
  await page.locator('.tb-tree [role="treeitem"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowDown')
  check('file tree', await page.evaluate(() => document.activeElement?.textContent?.includes('payments')), 'ArrowDown did not focus the payments folder')
  await page.keyboard.press('ArrowRight')
  check('file tree', await page.evaluate(() => document.activeElement?.textContent?.includes('client.ts')), 'ArrowRight did not focus the first child')
  await page.keyboard.press('ArrowLeft')
  check('file tree', await page.evaluate(() => document.activeElement?.textContent?.includes('payments')), 'ArrowLeft did not return to the parent')
})

await scenario('sort list keyboard reordering', async (page) => {
  await page.goto(`${base}/b/sort-list`)
  await page.waitForSelector('.tb-sort-grip')
  const before = await page.locator('.tb-sort-row').first().textContent()
  await page.locator('.tb-sort-grip').first().focus()
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(100)
  const after = await page.locator('.tb-sort-row').first().textContent()
  check('sort list', before !== after, 'ArrowDown did not reorder the first item')
  check('sort list', await page.evaluate(() => document.activeElement?.classList.contains('tb-sort-grip')), 'focus was not retained on the moved item')
  check('sort list', await page.evaluate(() => document.querySelector('[role="status"]')?.textContent?.includes('moved to position 2')), 'reorder was not announced politely')
})

await scenario('slider keyboard interaction', async (page) => {
  await page.goto(`${base}/b/range-slider`)
  await page.waitForSelector('.tb-range [role="slider"]')
  await page.locator('.tb-range [role="slider"]').first().focus()
  await page.keyboard.press('Home')
  check('range slider', await page.evaluate(() => document.querySelector('.tb-range [role="slider"]')?.getAttribute('aria-valuenow') === '0'), 'Home did not move the minimum thumb to zero')

  await page.goto(`${base}/b/knob`)
  await page.waitForSelector('.tb-knob [role="slider"]')
  await page.locator('.tb-knob [role="slider"]').focus()
  await page.keyboard.press('End')
  check('knob', await page.evaluate(() => document.querySelector('.tb-knob [role="slider"]')?.getAttribute('aria-valuenow') === document.querySelector('.tb-knob [role="slider"]')?.getAttribute('aria-valuemax')), 'End did not move the knob to its maximum')

  await page.goto(`${base}/b/elastic-slider`)
  await page.waitForSelector('.tb-elastic [role="slider"]')
  await page.locator('.tb-elastic [role="slider"]').focus()
  await page.keyboard.press('End')
  check('elastic slider', await page.evaluate(() => document.querySelector('.tb-elastic [role="slider"]')?.getAttribute('aria-valuenow') === '100'), 'End did not move the slider to 100')
})

await scenario('radio group and accordion keyboard interaction', async (page) => {
  await page.goto(`${base}/b/kpi-card`)
  await page.waitForSelector('.tb-kpi [role="radio"]')
  check('kpi radio', await page.evaluate(() => document.querySelectorAll('.tb-kpi [role="radio"][tabindex="0"]').length === 1), 'radiogroup does not use exactly one tab stop')
  await page.locator('.tb-kpi [role="radio"]').first().focus()
  await page.keyboard.press('ArrowRight')
  check('kpi radio', await page.evaluate(() => document.activeElement?.textContent === '30 d' && document.activeElement?.getAttribute('aria-checked') === 'true'), 'ArrowRight did not select and focus the next radio')

  await page.goto(`${base}/b/accordion`)
  await page.waitForSelector('.tb-acc button')
  await page.locator('.tb-acc button').first().focus()
  await page.keyboard.press('ArrowDown')
  check('accordion', await page.evaluate(() => document.activeElement?.textContent?.includes('Where are')), 'ArrowDown did not focus the next accordion trigger')
  check('accordion', await page.evaluate(() => document.querySelector('.tb-acc button')?.getAttribute('aria-controls') === document.querySelector('.tb-acc [role="region"]')?.id), 'trigger is not connected to its panel')
})

await scenario('toolbar and pagination keyboard interaction', async (page) => {
  await page.goto(`${base}/b/feedback-bar`)
  await page.waitForSelector('.tb-feedback-bar button')
  check('feedback toolbar', await page.evaluate(() => document.querySelectorAll('.tb-feedback-bar button[tabindex="0"]').length === 1), 'toolbar does not use exactly one tab stop')
  await page.locator('.tb-feedback-bar button').first().focus()
  await page.keyboard.press('End')
  check('feedback toolbar', await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Regenerate'), 'End did not focus the last toolbar action')

  await page.goto(`${base}/b/tooltip`)
  await page.waitForSelector('.tb-tips button')
  await page.locator('.tb-tips button').first().focus()
  await page.keyboard.press('ArrowRight')
  check('tooltip toolbar', await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Italic'), 'ArrowRight did not move toolbar focus')

  await page.goto(`${base}/b/toolbar-dynamic`)
  await page.waitForSelector('.cur-tb-btn')
  check('dynamic toolbar', await page.evaluate(() => document.querySelectorAll('.cur-tb-bar button[tabindex="0"]').length === 1), 'dynamic toolbar does not use exactly one tab stop')
  await page.locator('.cur-tb-btn').first().focus()
  await page.keyboard.press('End')
  check('dynamic toolbar', await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Settings'), 'End did not focus the final dynamic toolbar action')
  await page.click('.cur-tb-btn[aria-label="Search"]')
  await page.waitForSelector('.cur-tb-search input')
  check('dynamic toolbar', await page.evaluate(() => document.activeElement?.tagName === 'INPUT'), 'expanding Search did not focus its input')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(100)
  check('dynamic toolbar', await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Search'), 'Escape did not restore focus to Search')

  await page.goto(`${base}/b/pagination`)
  await page.waitForSelector('.tb-pages [aria-current="page"]')
  await page.locator('.tb-pages [aria-current="page"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(80)
  check('pagination', await page.evaluate(() => document.activeElement?.getAttribute('aria-current') === 'page' && document.activeElement?.textContent?.trim() === '2'), 'ArrowRight did not move page and focus together')
  await page.keyboard.press('End')
  await page.waitForTimeout(80)
  check('pagination', await page.evaluate(() => document.activeElement?.getAttribute('aria-current') === 'page' && document.activeElement?.textContent?.trim() === '9'), 'End did not focus the last page')
})

await scenario('vendored composite keyboard interaction', async (page) => {
  await page.goto(`${base}/b/slide-confirm`)
  await page.waitForSelector('.sld-grip')
  await page.locator('.sld-grip').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.sld-grip')?.getAttribute('aria-label') === 'Confirmed')
  check('slide confirm keyboard', await page.evaluate(() => document.activeElement?.classList.contains('sld-grip')), 'focus did not remain on the confirmation control')

  await page.goto(`${base}/b/card-swap`)
  await page.waitForSelector('.csw-card[data-front]')
  check('card swap keyboard', await page.evaluate(() => document.querySelectorAll('.csw-card[data-front][role="button"][tabindex="0"]').length === 1), 'front card is not the single keyboard stop')
  await page.locator('.csw-card[data-front]').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.textContent?.includes('Bloom'))
  check('card swap keyboard', await page.evaluate(() => document.activeElement?.getAttribute('role') === 'button'), 'focus did not move to the next front card')

  await page.goto(`${base}/b/heat-word`)
  await page.waitForSelector('.heat[role="button"]')
  await page.locator('.heat').focus()
  const heatBefore = await page.evaluate(() => document.querySelector('.heat')?.getAttribute('aria-label') ?? '')
  await page.keyboard.press('Space')
  await page.waitForFunction((before) => document.querySelector('.heat')?.getAttribute('aria-label') !== before, heatBefore)
  check('heat word keyboard', await page.evaluate(() => document.activeElement?.classList.contains('heat')), 'focus did not remain on the heat word control')

  await page.goto(`${base}/b/image-compare`)
  await page.waitForSelector('.cmp[role="slider"]')
  await page.locator('.cmp').focus()
  await page.keyboard.press('End')
  await page.waitForFunction(() => document.querySelector('.cmp')?.getAttribute('aria-valuenow') === '100')
  await page.keyboard.press('Home')
  await page.waitForFunction(() => document.querySelector('.cmp')?.getAttribute('aria-valuenow') === '0')
  check('image compare keyboard', true, 'unreachable')

  await page.goto(`${base}/b/magnet-select`)
  await page.waitForSelector('.mag [role="radio"]')
  check('magnetic select keyboard', await page.evaluate(() => document.querySelectorAll('.mag [role="radio"][tabindex="0"]').length === 1), 'radiogroup does not use exactly one tab stop')
  await page.locator('.mag [role="radio"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  check('magnetic select keyboard', await page.evaluate(() => document.activeElement?.getAttribute('aria-checked') === 'true' && document.activeElement?.getAttribute('tabindex') === '0'), 'ArrowRight did not select and focus the next magnetic option')

  await page.goto(`${base}/b/picker`)
  await page.waitForSelector('.pik-pill')
  await page.locator('.pik-pill').focus()
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'option')
  await page.keyboard.press('ArrowDown')
  const pickerSecond = await page.evaluate(() => document.activeElement?.textContent ?? '')
  check('picker keyboard', pickerSecond.length > 0, 'ArrowDown did not move through listbox options')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.pik-card', { state: 'detached' })
  check('picker keyboard', await page.evaluate(() => document.activeElement?.classList.contains('pik-pill') && document.querySelector('.pik-pill')?.getAttribute('aria-expanded') === 'false'), 'Escape did not close the listbox and restore trigger focus')

  await page.goto(`${base}/b/emoji-reactions`)
  await page.waitForSelector('.rxn-add')
  await page.locator('.rxn-add').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.rxn-pill [role="menuitem"]')
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem')
  await page.keyboard.press('ArrowRight')
  check('reactions keyboard', await page.evaluate(() => document.activeElement?.getAttribute('role') === 'menuitem' && document.activeElement?.getAttribute('tabindex') === '0'), 'ArrowRight did not move through reaction menu items')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.rxn-pill', { state: 'detached' })
  check('reactions keyboard', await page.evaluate(() => document.activeElement?.classList.contains('rxn-add') && document.querySelector('.rxn-add')?.getAttribute('aria-expanded') === 'false'), 'Escape did not close the reaction menu and restore focus')

  await page.goto(`${base}/b/stacked-bars`)
  await page.waitForSelector('.stb-seg-ctl [role="radio"]')
  await page.locator('.stb-seg-ctl [role="radio"][tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  check('stacked bars keyboard', await page.evaluate(() => document.activeElement?.textContent === 'Day' && document.activeElement?.getAttribute('aria-checked') === 'true'), 'ArrowRight did not wrap from Week to Day')
  await page.keyboard.press('End')
  check('stacked bars keyboard', await page.evaluate(() => document.activeElement?.textContent === 'Week' && document.activeElement?.getAttribute('aria-checked') === 'true'), 'End did not select Week')

  await page.goto(`${base}/b/time-scrubber`)
  await page.waitForSelector('.tms-ruler[role="slider"]')
  await page.locator('.tms-ruler').focus()
  await page.keyboard.press('End')
  await page.waitForFunction(() => document.querySelector('.tms-ruler')?.getAttribute('aria-valuenow') === '1439')

  await page.goto(`${base}/b/wake-slider`)
  await page.waitForSelector('.wks-track[role="slider"]')
  await page.locator('.wks-track').focus()
  await page.keyboard.press('End')
  await page.keyboard.press('PageDown')
  await page.waitForFunction(() => document.querySelector('.wks-track')?.getAttribute('aria-valuenow') === '90')
})

await scenario('remaining disclosure focus interaction', async (page) => {
  await page.goto(`${base}/b/liq-create`)
  await page.waitForSelector('.crt-pill')
  check('create menu hidden focus', await page.evaluate(() => [...document.querySelectorAll('.crt-item button')].every((b) => b.tabIndex === -1)), 'closed create menu actions are tabbable')
  await page.locator('.crt-pill').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.matches('.crt-item button'))
  check('create menu keyboard', await page.evaluate(() => document.querySelector('.crt-panel')?.getAttribute('aria-hidden') !== 'true'), 'keyboard opening did not expose the create menu')
  await page.keyboard.press('Escape')
  check('create menu keyboard', await page.evaluate(() => document.activeElement?.classList.contains('crt-pill') && document.querySelector('.crt-panel')?.getAttribute('aria-hidden') === 'true'), 'Escape did not close the create menu and restore focus')

  await page.goto(`${base}/b/asset-swap`)
  await page.waitForSelector('.swp-coin')
  await page.locator('.swp-coin').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.classList.contains('swp-pick-row'))
  check('asset swap focus', await page.evaluate(() => document.querySelector('[role="dialog"]') !== null), 'asset picker did not receive initial focus')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.classList.contains('swp-coin'))
  check('asset swap focus', true, 'unreachable')

  await page.goto(`${base}/b/figma-comment`)
  await page.waitForSelector('.cur-fc-avatar')
  await page.locator('.cur-fc-avatar').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT')
  await page.keyboard.press('Escape')
  check('figma comment focus', await page.evaluate(() => document.activeElement?.classList.contains('cur-fc-avatar')), 'Escape did not restore the comment pin focus')

  await page.goto(`${base}/b/apple-invites`)
  await page.waitForSelector('.cur-inv-card[tabindex="0"]')
  await page.locator('.cur-inv-card[tabindex="0"]').focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(120)
  check('apple invites focus', await page.evaluate(() => document.activeElement?.classList.contains('cur-inv-card') && document.activeElement?.getAttribute('tabindex') === '0'), 'focus did not stay on the front invite')

  await page.goto(`${base}/b/seek`)
  await page.waitForSelector('.sek-hit')
  await page.locator('.sek-hit').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.classList.contains('sek-hit'))
  check('seek focus', true, 'unreachable')

  await page.goto(`${base}/b/action-node`)
  await page.waitForSelector('.nod-act')
  await page.locator('.nod-act').first().focus()
  await page.waitForFunction(() => document.querySelector('.nod-card')?.hasAttribute('data-on'))
  check('action node keyboard', await page.evaluate(() => document.activeElement?.classList.contains('nod-act')), 'keyboard focus did not open the action fan')

  await page.goto(`${base}/b/huddle`)
  await page.waitForSelector('.hdl-go')
  check('huddle honesty', await page.evaluate(() => document.body.textContent.includes('More options') === false), 'inert More options control is still present')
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

await scenario('hold cancellation normal', (page) => checkHoldButton(page, base))
await scenario('hold cancellation reduced', (page) => checkHoldButton(page, base), { reducedMotion: true })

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

const axeRoutes = ['/', '/blocks', '/b/prompt-box', '/b/context-meter', '/b/border-beam', '/docs', '/changelog']
const themes = ['light', 'dark']
for (const theme of themes) {
  for (const route of axeRoutes) {
    await scenario(`axe ${theme} ${route}`, async (page) => {
      await page.goto(`${base}${route}`)
      if (route.startsWith('/b/')) await waitForPreview(page, route.slice(3))
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000)
      const { violations } = await new AxeBuilder({ page }).analyze()
      for (const v of violations) fail(`axe ${theme} ${route}`, `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
    }, { init: `localStorage.setItem('tacto-theme', '${theme}')` })
  }
}
console.log(`axe: ${axeRoutes.length} routes per theme (${axeRoutes.filter((r) => r.startsWith('/b/')).length} block pages), ${themes.length} themes`)

await browser.close()
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n${failures.map((f) => `- ${f}`).join('\n')}`)
  process.exit(1)
}
console.log('\nverify-blocks: all checks passed')
