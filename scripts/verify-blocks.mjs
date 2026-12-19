import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium, errors } from 'playwright'
import { ownDefs } from '../src/blocks/own-data.ts'
import { contrastRatio, DEFAULT_ORIGIN, DNA_PRESETS } from '../src/lib/dna.ts'
import { checkHoldButton } from './check-hold-button.mjs'
import { checkMenuResize, checkRouteMeta } from './check-shell.mjs'
import { checkChartHover } from './check-chart-hover.mjs'
import { checkCombobox, checkProgressFill, checkStatusContrast } from './check-block-accessibility.mjs'
import { checkCompilerDefaults } from './check-compiler-defaults.mjs'
import { checkOnboarding } from './check-onboarding.mjs'

const base = (process.env.TACTO_BASE_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '')
const origin = new URL(base).origin
const mockCloud = ['localhost', '127.0.0.1', '::1'].includes(new URL(base).hostname)
const slugs = JSON.parse(readFileSync(new URL('../public/r/registry.json', import.meta.url), 'utf8')).items.map(({ name }) => name)
// Positional args narrow the page sweep for iteration loops: node scripts/verify-blocks.mjs prompt-box combobox
const sweepFilter = process.argv.slice(2).filter((a) => !a.startsWith('-'))
const sweepSlugs = sweepFilter.length ? slugs.filter((s) => sweepFilter.some((f) => s.includes(f))) : slugs
const unmatchedFilters = sweepFilter.filter((f) => !slugs.some((s) => s.includes(f)))
if (unmatchedFilters.length) {
  console.error(`No blocks match filter: ${unmatchedFilters.join(', ')}`)
  process.exit(1)
}
if (sweepFilter.length) console.log(`sweep filtered to ${sweepSlugs.length} of ${slugs.length} blocks: ${sweepSlugs.join(', ')}`)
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

try {
  const probe = await fetch(base, { signal: AbortSignal.timeout(5000) })
  if (!probe.ok) throw new Error(`status ${probe.status}`)
} catch (error) {
  console.error(`audit:blocks cannot reach ${base} (${error instanceof Error ? error.message : error}).`)
  console.error('Build and serve the app first: npm run build && npm run preview  (or pass TACTO_BASE_URL).')
  process.exit(1)
}
const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const newPage = async (context) => { const page = await context.newPage(); await page.bringToFront(); return [page, watch(page)] }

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

for (let i = 0; i < sweepSlugs.length; i += 20) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  for (const slug of sweepSlugs.slice(i, i + 20)) {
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
console.log(`blocks: ${sweepSlugs.length} pages checked`)
const missingForms = sweepFilter.length ? [] : [...ownSlugs].filter((slug) => !checkedForms.has(slug))
check('forms', missingForms.length === 0, `missing checks: ${missingForms.join(', ')}`)
if (!missingForms.length) {
  const internal = Number(checkedForms.has('chat-thread'))
  console.log(`forms: ${checkedForms.size - internal} hosted, ${internal} internal`)
}

for (let i = 0; i < sweepSlugs.length; i += 20) {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true })
  for (const slug of sweepSlugs.slice(i, i + 20)) {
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
console.log(`blocks: ${sweepSlugs.length} mobile viewport pages checked`)

async function scenario(name, run, { viewport = { width: 1440, height: 900 }, init, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport, ...(reducedMotion ? { reducedMotion: 'reduce' } : {}) })
  if (init) await context.addInitScript(init)
  if (mockCloud) await context.route('**/api/cloud', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: false, configured: false, authentication: 'optional', transport: 'same-origin' }) }))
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

const clipboardInit = () => {
  window.__copies = []
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async (text) => { window.__copies.push(text) },
  } })
}
const clipboardFailInit = () => {
  window.__copies = []
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async () => { throw new DOMException('denied', 'NotAllowedError') },
  } })
}
const clipboardMissingInit = () => {
  window.__copies = []
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
}
const readCopyFile = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const copyBundle = (slug) => JSON.parse(readCopyFile(`public/r/${slug}.json`))
async function copyText(page, button) {
  const before = await page.evaluate(() => window.__copies.length)
  await button.click()
  await page.waitForFunction((count) => window.__copies.length > count, before)
  const [count, text] = await page.evaluate(() => [window.__copies.length, window.__copies.at(-1)])
  assert.equal(count, before + 1)
  return text
}
async function openCopyPanel(page, tab) {
  await page.locator(`#bench-tab-${tab}`).click()
  const panel = page.locator(`#bench-panel-${tab}`)
  await panel.waitFor({ state: 'visible' })
  return panel
}
// The copy bundle loads on intent (hover, focus, or opening a source tab). The copy CTA stays
// focusable/enabled and awaits the source before copying, so tests just express hover intent.
async function expectCopyReady(page) {
  await page.locator('.inspector-cta').hover()
}
async function copyBrief(page, slug) {
  await expectCopyReady(page)
  const text = await copyText(page, page.locator('.inspector-cta'))
  const panel = await openCopyPanel(page, 'agent')
  assert.ok(text === await copyText(page, panel.locator('.bench-copy')), `${slug}: agent controls disagree`)
  assert.ok(text.includes(`npx shadcn@latest add ${origin}/r/${slug}.json`), slug)
  assert.ok(!/;base64,|\/(?:lab|blocks|crowd)\/[^'"\s]+\.jpg/i.test(text), slug)
  return text
}

for (const slug of ['lens-zoom', 'card-swap']) {
  const mobile = slug === 'lens-zoom'
  await scenario(`portable copy ${slug}`, async (page) => {
    let requests = 0
    page.on('request', (r) => { if (new URL(r.url()).pathname === `/r/${slug}.json`) requests++ })
    await page.goto(`${base}/b/${slug}`)
    await waitForPreview(page, slug)
    check('standalone inspector', await page.locator('.inspector .knob-static').count() === 0 && await page.locator('.inspector-note').count() === 1, `${slug}: shared spring controls must not render for a standalone block`)
    await expectCopyReady(page)
    const panel = await openCopyPanel(page, 'code')
    const { files } = copyBundle(slug)
    const raw = panel.locator('.bench-raw')
    assert.ok((await raw.locator('summary').innerText()).includes('Includes embedded images'))
    assert.equal(await raw.evaluate((el) => el.open), false)
    await panel.locator('.bench-shared summary').click()
    const prefix = `/*\n${readCopyFile('src/vendor/bencho/LICENSE').trim()}\n*/\n\n`
    for (const { target, content } of files) {
      const row = panel.getByRole('group', { name: target, exact: true })
      const button = row.locator('.bench-copy')
      const copied = await copyText(page, button)
      const local = target.startsWith(`components/tacto/${slug}/`)
      assert.ok(copied === (slug === 'card-swap' && local ? prefix : '') + content, `${slug}: wrong copy for ${target}`)
      if (mobile && target.endsWith('.tsx')) assert.equal(copied.split('data:image/jpeg;base64,').length - 1, 2)
      if (mobile && local && target.endsWith('.css')) assert.ok(copied.startsWith("@import '../tacto-tokens.css';"))
      assert.ok(await button.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const panel = el.closest('.bench-code').getBoundingClientRect()
        return r.width > 0 && r.left >= Math.max(0, panel.left) && r.right <= Math.min(innerWidth, panel.right) && document.documentElement.scrollWidth <= innerWidth
      }), `${target}: clipped copy button`)
    }
    assert.equal(await raw.evaluate((el) => el.open), false)
    await raw.locator('summary').click()
    const pre = raw.locator('pre.code')
    const entry = files.find((f) => f.target.endsWith('.tsx'))
    assert.ok(await pre.textContent() === entry.content, `${slug}: incomplete raw file`)
    assert.ok(await pre.evaluate((el) => {
      return el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX === 'auto' && document.documentElement.scrollWidth <= innerWidth
    }), `${slug}: raw file must scroll inside the code panel`)
    const text = await copyBrief(page, slug)
    check('standalone copy brief', !text.includes('useFeel().setCustomSpring'), `${slug}: standalone brief must not mention the shared spring`)
    for (const { target } of files) assert.ok(text.includes(`- File: ${target}`), target)
    assert.ok(!text.includes('```tsx') && text.includes('image data'), slug)
    assert.equal(requests, 1, slug)
  }, { init: clipboardInit, viewport: mobile ? { width: 320, height: 568 } : { width: 1440, height: 900 } })
}

await scenario('portable copy prompt-box', async (page) => {
  await page.goto(`${base}/b/prompt-box`)
  await waitForPreview(page, 'prompt-box')
  await expectCopyReady(page)
  for (const label of ['Reply duration', 'Stiffness']) await page.locator('.inspector label').filter({ hasText: label }).locator('input').press('ArrowRight')
  const text = await copyBrief(page, 'prompt-box')
  const spring = 'Custom spring (useFeel().setCustomSpring): { stiffness: 440, damping: 17, mass: 1 }'
  for (const setting of ['Adjusted props: replyMs={2300}', spring]) assert.equal(text.split(setting).length, 2, setting)
  assert.ok(text.includes('<FeelProvider>') && text.includes(`npm install ${copyBundle('prompt-box').dependencies.join(' ')}`))
  await page.locator('.bench-bar a[aria-label^="Next:"]').click()
  await waitForPreview(page, 'tool-approval')
  const next = await copyBrief(page, 'tool-approval')
  assert.ok(next.includes('components/tacto/ToolApproval.tsx') && !next.includes('PromptBox.tsx') && !next.includes('Adjusted props:') && next.includes(spring))
}, { init: clipboardInit })

await scenario('portable copy retry', async (page) => {
  const bundle = copyBundle('prompt-box')
  await page.route('**/r/prompt-box.json', (route) => route.fulfill({ status: 200, json: { ...bundle, name: 'wrong' } }), { times: 1 })
  await page.goto(`${base}/b/prompt-box`)
  await waitForPreview(page, 'prompt-box')
  assert.equal(await page.locator('.inspector-cta').isDisabled(), false, 'agent CTA must stay focusable before the source loads')
  await page.locator('.inspector-cta').hover()
  const cli = await copyText(page, page.getByRole('button', { name: 'Copy CLI command', exact: true }))
  assert.equal(cli, `npx shadcn@latest add ${origin}/r/prompt-box.json`)
  const panel = await openCopyPanel(page, 'code')
  const alert = panel.getByRole('alert')
  await alert.waitFor({ state: 'visible' })
  assert.ok(await panel.locator('.bench-copy').isDisabled())
  await alert.getByRole('button', { name: 'Retry' }).click()
  await panel.locator('.bench-source').first().waitFor()
  const entry = bundle.files.find((f) => f.target === 'components/tacto/PromptBox.tsx')
  assert.ok(await copyText(page, panel.getByRole('group', { name: entry.target }).locator('.bench-copy')) === entry.content)
}, { init: clipboardInit })

const copyFieldCommand = `npx shadcn@latest add ${DEFAULT_ORIGIN}/r/copy-field.json`
const copyHonestyFixtures = [
  { slug: 'copy-field', selector: '.tb-copy', label: `Copy: ${copyFieldCommand}`, expected: copyFieldCommand },
  { slug: 'code-block', selector: '.tb-code-copy', label: 'Copy code', expected: [
    'export async function renew(s: Session) {',
    '  const token = await fetchToken(s.id)',
    '  cache.clear(s.id)',
    '  return { ...s, token }',
    '}',
  ].join('\n') },
]
async function copyDemoButton(page, fixture) {
  await page.goto(`${base}/b/${fixture.slug}`)
  await waitForPreview(page, fixture.slug)
  const button = page.locator(fixture.selector)
  await button.waitFor({ state: 'visible' })
  assert.equal(await button.getAttribute('aria-label'), fixture.label)
  assert.equal(await button.locator('.lucide-check').count(), 0)
  return button
}
async function checkClipboardFailure(page, fixture) {
  const button = await copyDemoButton(page, fixture)
  await button.click()
  for (const wait of [100, 100, 200]) {
    await page.waitForTimeout(wait)
    assert.equal(await button.getAttribute('aria-label'), fixture.label, `${fixture.slug}: aria-label changed after a failed copy`)
    assert.notEqual(await button.getAttribute('data-copied'), 'true', `${fixture.slug}: data-copied appeared after a failed copy`)
    assert.equal(await button.locator('.lucide-check').count(), 0, `${fixture.slug}: Check icon appeared after a failed copy`)
    assert.equal(await page.evaluate(() => window.__copies.length), 0, `${fixture.slug}: failed copy wrote to the clipboard`)
  }
}
async function checkClipboardSuccess(page, fixture) {
  const button = await copyDemoButton(page, fixture)
  await button.click()
  await button.locator('.lucide-check').waitFor({ state: 'attached', timeout: 1000 })
  assert.equal(await button.getAttribute('aria-label'), 'Copied')
  if (fixture.slug === 'copy-field') {
    assert.equal(await button.getAttribute('data-copied'), 'true')
    assert.equal(await button.locator('em').textContent(), 'Copied')
  }
  assert.deepEqual(await page.evaluate(() => window.__copies), [fixture.expected])
}
for (const fixture of copyHonestyFixtures) {
  await scenario(`clipboard rejected stays honest ${fixture.slug}`, (page) => checkClipboardFailure(page, fixture), { init: clipboardFailInit })
  await scenario(`clipboard missing stays honest ${fixture.slug}`, (page) => checkClipboardFailure(page, fixture), { init: clipboardMissingInit })
  await scenario(`clipboard success control ${fixture.slug}`, (page) => checkClipboardSuccess(page, fixture), { init: clipboardInit })
}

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

await scenario('catalog recipe filter', async (page) => {
  await page.goto(`${base}/blocks?recipe=agent-console`)
  await page.waitForSelector('.recipe-panel')
  const status = await page.locator('.catalog-status').textContent()
  check('catalog recipe filter', /Showing 5 of 5 blocks in Agent console/.test(status ?? ''), `recipe status: ${status}`)
  check('catalog recipe filter', (await cards(page)) === 5, 'recipe did not narrow to its recommended blocks')

  await page.goto(`${base}/blocks?recipe=agent-console&cat=Agents`)
  await page.waitForSelector('.catalog-status')
  check('catalog recipe filter', (await cards(page)) === 4, 'category intersection must exclude off-category recommendations')

  await page.goto(`${base}/blocks?recipe=agent-console&cat=Feedback&q=prompt`)
  await page.waitForSelector('.empty-state')
  check('catalog recipe filter', (await cards(page)) === 0, 'intersection must not silently expand back to all blocks')
  await page.click('text=Clear filters')
  await page.waitForTimeout(600)
  check('catalog recipe filter', (await cards(page)) === slugs.length, 'full reset did not restore all blocks')

  for (const bad of ['recipe=unknown', 'recipe=', 'recipe=agent-console&recipe=workbench-split']) {
    await page.goto(`${base}/blocks?${bad}`)
    await page.waitForSelector('.masonry')
    check('catalog recipe filter', (await page.locator('.recipe-panel').count()) === 0 && (await cards(page)) === slugs.length, `${bad} must fall back to the ordinary catalog`)
  }

  await page.goto(`${base}/blocks?recipe=agent-console`)
  await page.waitForSelector('.recipe-panel')
  await page.fill('.field input', 'diff')
  await page.waitForTimeout(600)
  check('catalog recipe filter', new URL(page.url()).searchParams.get('recipe') === 'agent-console', 'typing must preserve the recipe key')

  await page.goto(`${base}/blocks`)
  await page.waitForSelector('.masonry')
  await page.locator('.recipe-field select').selectOption('instrument-hero')
  await page.waitForTimeout(600)
  check('catalog recipe filter', new URL(page.url()).searchParams.get('recipe') === 'instrument-hero', 'select did not apply the recipe')
  await page.goBack()
  await page.waitForTimeout(600)
  check('catalog recipe filter', !new URL(page.url()).searchParams.get('recipe'), 'browser Back must restore the pre-recipe URL')

  await page.goto(`${base}/blocks?recipe=agent-console`)
  await page.waitForSelector('.recipe-details')
  await page.locator('.recipe-details summary').click()
  check('catalog recipe filter', await page.locator('.recipe-details[open]').count() === 1, 'composition rules disclosure did not open')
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
  check('palette Home/End', endSelected.includes('Tacto Cloud'), `End selection: ${endSelected}`)
  await page.keyboard.press('Home')
  const homeSelected = await page.evaluate(() => document.querySelector('.palette [aria-selected="true"]')?.textContent ?? '')
  check('palette Home/End', homeSelected.includes('Prompt box'), `Home selection: ${homeSelected}`)
  await page.keyboard.press('Escape')

  // A focusable listbox used to let global shortcuts pull focus behind the modal on /blocks.
  await page.goto(`${base}/blocks`)
  await page.waitForSelector('.search')
  await page.focus('.search')
  await page.keyboard.press('Control+k')
  await page.waitForSelector('.palette input')
  await page.waitForFunction(() => document.activeElement?.matches('.palette input'))
  check('palette listbox', await page.locator('#palette-list[tabindex]').count() === 0, 'listbox must not be a separate tab stop')
  await page.keyboard.press('Tab')
  await page.keyboard.press('/')
  check('palette focus', await page.evaluate(() => Boolean(document.activeElement?.matches('.palette input'))), 'Tab or / moved focus out of the combobox input')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.palette', { state: 'detached' })
  check('palette focus', await page.evaluate(() => document.activeElement?.classList.contains('search') && !document.querySelector('.masonry input:focus')), 'closing the palette must restore the search trigger, not the catalog filter')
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
  check('block route focus', await page.evaluate(() => document.activeElement?.tagName === 'H1' && document.activeElement.checkVisibility() && !document.activeElement.classList.contains('sr-only')), `focused: ${await page.evaluate(() => document.activeElement?.className || document.activeElement?.tagName || 'none')}`)
  check('block route focus', await page.evaluate(() => document.activeElement === document.querySelector('.block-page > .block-heading > h1')), `unexpected h1 for ${name}`)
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

const calendarSelector = '.stage-frame[data-slug="date-picker"] .tb-date'
const june = { year: 2025, month: 6, label: 'June', lead: 6, days: 30 }
const dateCases = [june, { year: 2025, month: 9, label: 'September', lead: 0, days: 30 }, { year: 2024, month: 2, label: 'February', lead: 3, days: 29 }]

async function settledGrid(page, label) {
  await page.waitForFunction(([selector, month]) => {
    const grids = document.querySelectorAll(`${selector} [role="grid"]`)
    if (grids.length !== 1 || grids[0].getAttribute('aria-label') !== month) return false
    const style = getComputedStyle(grids[0])
    return style.opacity === '1' && (style.transform === 'none' || new DOMMatrixReadOnly(style.transform).isIdentity)
  }, [calendarSelector, label], { timeout: 5000 })
  return page.locator(calendarSelector).getByRole('grid', { name: label, exact: true })
}

async function openCalendar(page, { year, month, label }) {
  const noon = await page.evaluate(([y, m]) => new Date(y, m - 1, 1, 12).getTime(), [year, month])
  await page.clock.setFixedTime(noon)
  await page.goto(`${base}/b/date-picker`)
  await waitForPreview(page, 'date-picker')
  await page.evaluate(() => document.fonts.ready)
  return settledGrid(page, `${label} ${year}`)
}

function opaqueHex(value) {
  const match = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value)
  assert.ok(match, `Expected an opaque RGB color, got ${value}`)
  return `#${match.slice(1).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`
}
function checkContrast(where, pair, expected) {
  const [fg, bg] = pair.map(opaqueHex)
  const ratio = contrastRatio(fg, bg)
  check(where, fg === expected[0] && bg === expected[1], `painted ${fg} on ${bg}, expected ${expected.join(' on ')}`)
  check(where, Number.isFinite(ratio) && ratio >= 4.5, `contrast ${ratio.toFixed(2)}:1 for ${fg} on ${bg}`)
}

async function checkCalendarFocus(page, month, focused, selected) {
  const grid = await settledGrid(page, month)
  const name = (d) => month.replace(' ', ` ${d}, `)
  const day = grid.getByRole('button', { name: name(focused), exact: true })
  assert.ok(await day.evaluate((el) => document.activeElement === el && el.tabIndex === 0), `expected focus: ${name(focused)}`)
  assert.equal(await grid.locator('button[tabindex="0"]').count(), 1)
  assert.deepEqual(await grid.evaluate((el) => {
    const picks = []
    for (const b of el.querySelectorAll('button')) {
      if (b.getAttribute('aria-pressed') !== b.closest('[role="gridcell"]').getAttribute('aria-selected')) throw new Error('Selection attributes disagree')
      if (b.getAttribute('aria-pressed') === 'true') picks.push(b.getAttribute('aria-label'))
    }
    return picks
  }), selected === null ? [] : [name(selected)])
}

for (const fixture of dateCases) {
  const { label, year } = fixture
  const modes = fixture === june ? [['light', 1440], ['dark', 1440], ['light', 320], ['dark', 320]] : [['light', 1440]]
  for (const [theme, width] of modes) {
    const where = `date grid ${label} ${year} ${theme} ${width}`
    await scenario(where, async (page) => {
      const grid = await openCalendar(page, fixture)
      const calendar = page.locator(calendarSelector)
      const problems = await calendar.evaluate((root, { label, year, lead, days }) => {
        const center = (el) => { const r = el.getBoundingClientRect(); return r.x + r.width / 2 }
        const headers = [...root.querySelectorAll('.tb-date-week span')].map(center)
        const rows = [...root.querySelectorAll('[role="row"]')]
        const issues = []
        if (headers.length !== 7 || rows.length !== Math.ceil((lead + days) / 7)) issues.push('wrong column or row count')
        for (const [r, row] of rows.entries()) {
          const cells = [...row.querySelectorAll('[role="gridcell"]')]
          if (cells.length !== 7) issues.push(`week ${r} has ${cells.length} cells`)
          for (const [column, cell] of cells.entries()) {
            const day = r * 7 + column + 1 - lead
            const button = cell.querySelector('button')
            const rect = cell.getBoundingClientRect()
            if (!rect.width || !rect.height) issues.push(`missing box ${r}:${column}`)
            if (day < 1 || day > days) {
              if (cell.tabIndex >= 0 || cell.childElementCount || cell.textContent.trim()) issues.push(`nonempty spacer ${r}:${column}`)
            } else if (button?.getAttribute('aria-label') !== `${label} ${day}, ${year}` || button.textContent.trim() !== String(day)) issues.push(`wrong day at ${r}:${column}`)
            if (Math.abs(center(button ?? cell) - headers[column]) > 1) issues.push(`column mismatch ${r}:${column}`)
          }
        }
        return issues
      }, fixture)
      check(where, problems.length === 0, problems.slice(0, 16).join('; '))
      const colors = DNA_PRESETS.tacto[theme]
      const pair = await grid.locator('button[aria-pressed="true"][aria-current="date"]').evaluate((b) => [getComputedStyle(b.querySelector('span')).color, getComputedStyle(b.querySelector('i')).backgroundColor])
      checkContrast(where, pair, [colors.accentInk, colors.accent])
      assert.equal(await grid.getByRole('button').count(), fixture.days)
      assert.equal(await grid.locator('button[tabindex="0"]').count(), 1)
      const second = grid.getByRole('button', { name: `${label} 2, ${year}`, exact: true })
      await second.focus()
      await page.keyboard.press('Enter')
      await grid.locator('button[aria-current="date"][aria-pressed="false"]').waitFor()
      const today = await calendar.evaluate((el) => [getComputedStyle(el.querySelector('button[aria-current="date"] span')).color, getComputedStyle(el).backgroundColor])
      checkContrast(`${where} today`, today, [colors.accentText, colors.surface])
      if (label === 'February') {
        await grid.getByRole('button', { name: 'February 29, 2024', exact: true }).focus()
        await page.keyboard.press('ArrowRight')
        await checkCalendarFocus(page, 'March 2024', 1, null)
      }
    }, { viewport: { width, height: width === 320 ? 568 : 900 }, init: `localStorage.setItem('tacto-theme', '${theme}')` })
  }
}

await scenario('date picker grid keyboard interaction', async (page) => {
  const grid = await openCalendar(page, june)
  await grid.getByRole('button', { name: 'June 1, 2025', exact: true }).focus()
  await checkCalendarFocus(page, 'June 2025', 1, 1)
  for (const [key, focused, selected, month = 'June 2025'] of [
    ['ArrowRight', 2, 1], ['Enter', 2, 2], ['ArrowDown', 9, 2], ['End', 15, 2], ['Home', 9, 2], ['Space', 9, 9], ['PageDown', 9, null, 'July 2025'], ['PageUp', 9, 9],
  ]) {
    await page.keyboard.press(key)
    await checkCalendarFocus(page, month, focused, selected)
  }
})

await scenario('light accent foregrounds', async (page) => {
  const { accentInk, accent } = DNA_PRESETS.tacto.light
  const sample = async (name, locator, pseudo = null) => {
    const pair = await locator.evaluate((el, pseudo) => {
      const style = getComputedStyle(el, pseudo)
      return [style.color, style.backgroundColor]
    }, pseudo)
    checkContrast(name, pair, [accentInk, accent])
  }
  for (const slug of ['prompt-box', 'chat-thread', 'timeline']) {
    await page.goto(`${base}/b/${slug}`)
    await waitForPreview(page, slug)
    const frame = page.locator(`.stage-frame[data-slug="${slug}"]`)
    if (slug === 'prompt-box') {
      await frame.getByRole('textbox', { name: 'Prompt' }).fill('Test')
      await frame.getByRole('button', { name: 'Send', exact: true }).click()
      await sample(slug, frame.locator('.tb-prompt[data-busy="true"] .tb-send'))
      await sample('selection', page.locator('body'), '::selection')
    } else if (slug === 'chat-thread') {
      await frame.getByLabel('Message').fill('Test')
      await sample(slug, frame.locator('.tb-chat-form button:enabled'))
    } else await sample(slug, frame.locator('.tb-time-dot[data-last="true"]'))
  }
}, { init: `localStorage.setItem('tacto-theme', 'light')` })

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

async function driveRangeToMinimum(input, minimum) {
  await input.press('Home')
  for (let i = 0; i < 40 && Number(await input.inputValue()) > minimum; i++) await input.press('ArrowLeft')
  assert.equal(Number(await input.inputValue()), minimum)
}

await scenario('range slider reconciles when maximum shrinks', async (page) => {
  await page.goto(`${base}/b/range-slider`)
  await waitForPreview(page, 'range-slider')
  const sliders = page.locator('.tb-range [role="slider"]')
  assert.deepEqual(await sliders.evaluateAll((els) => els.map((el) => el.getAttribute('aria-valuenow'))), ['20', '70'])
  assert.deepEqual(await sliders.evaluateAll((els) => els.map((el) => el.getAttribute('aria-valuemax'))), ['100', '100'])
  const control = page.locator('.inspector label').filter({ hasText: 'Maximum' }).locator('input')
  await driveRangeToMinimum(control, 20)
  const state = await page.evaluate(() => {
    const track = document.querySelector('.tb-range-track')?.getBoundingClientRect()
    const thumbs = [...document.querySelectorAll('.tb-range-thumb')].map((el) => {
      const slider = el.querySelector('[role="slider"]')
      const rect = el.getBoundingClientRect()
      return {
        now: Number(slider?.getAttribute('aria-valuenow')),
        max: Number(slider?.getAttribute('aria-valuemax')),
        left: rect.left,
        right: rect.right,
      }
    })
    const output = document.querySelector('.tb-range output')?.textContent ?? ''
    return {
      track: track ? { left: track.left, right: track.right } : null,
      thumbs,
      output,
      outputValues: [...output.matchAll(/\d+/g)].map((m) => Number(m[0])),
    }
  })
  check('range slider reconciles when maximum shrinks', state.thumbs.length === 2 && state.thumbs.every((t) => t.now <= t.max), `thumb aria values outside max: ${JSON.stringify(state)}`)
  check('range slider reconciles when maximum shrinks', Boolean(state.track) && state.thumbs.every((t) => state.track && t.left >= state.track.left - 1 && t.right <= state.track.right + 1), `thumb positions outside track: ${JSON.stringify(state)}`)
  check('range slider reconciles when maximum shrinks', state.thumbs[0]?.now <= state.thumbs[1]?.now - 10, `minimum thumb crosses maximum thumb minus gap: ${JSON.stringify(state)}`)
  check('range slider reconciles when maximum shrinks', state.outputValues.length === 2 && state.outputValues.every((n) => n <= 20), `output exceeds shrunk maximum: ${state.output}`)
})

await scenario('knob reconciles when steps shrink', async (page) => {
  await page.goto(`${base}/b/knob`)
  await waitForPreview(page, 'knob')
  const slider = page.locator('.tb-knob [role="slider"]')
  assert.equal(await slider.getAttribute('aria-valuenow'), '7')
  assert.equal(await slider.getAttribute('aria-valuemax'), '20')
  const control = page.locator('.inspector label').filter({ hasText: 'Steps' }).locator('input')
  await driveRangeToMinimum(control, 5)
  const values = await slider.evaluate((el) => ({ now: Number(el.getAttribute('aria-valuenow')), max: Number(el.getAttribute('aria-valuemax')) }))
  check('knob reconciles when steps shrink', values.now <= values.max, `aria-valuenow ${values.now} exceeds aria-valuemax ${values.max}`)
})

await scenario('pagination reconciles when pages shrink', async (page) => {
  await page.goto(`${base}/b/pagination`)
  await waitForPreview(page, 'pagination')
  const current = page.locator('.tb-pages [aria-current="page"]')
  await current.focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(80)
  assert.equal(await current.getAttribute('aria-label'), 'Page 9')
  const control = page.locator('.inspector label').filter({ hasText: 'Pages' }).locator('input')
  await driveRangeToMinimum(control, 3)
  assert.ok(await control.evaluate((el) => el === document.activeElement), 'automatic reconciliation moved focus')
  assert.equal(await current.count(), 1, 'pagination should keep exactly one current page after pages shrink')
  const label = await current.getAttribute('aria-label')
  assert.ok(label && Number(label.replace('Page ', '')) <= 3, `current page out of range: ${label}`)
  assert.equal(label, 'Page 3')
  const currentLabel = async () => page.locator('.tb-pages [aria-current="page"]').getAttribute('aria-label')
  await current.focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(80)
  assert.equal(await currentLabel(), 'Page 3')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(80)
  assert.equal(await currentLabel(), 'Page 2')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(80)
  assert.equal(await currentLabel(), 'Page 1')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(80)
  assert.equal(await currentLabel(), 'Page 1')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(80)
  assert.equal(await currentLabel(), 'Page 2')
})

for (const slug of ['line-chart', 'bar-chart']) {
  await scenario(`chart hover ${slug}`, async (page) => {
    await page.goto(`${base}/b/${slug}`)
    await waitForPreview(page, slug)
    await checkChartHover(page, slug)
  })
}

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

  await page.goto(`${base}/b/dialog`)
  await page.waitForSelector('.tb-dialog-host [data-demo]')
  await page.locator('.tb-dialog-host [data-demo]').click()
  await page.waitForSelector('[role="alertdialog"]')
  check('dialog escape', await page.evaluate(() => document.querySelector('[role="alertdialog"]')?.contains(document.activeElement) ?? false), 'focus did not move inside the dialog on open')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[role="alertdialog"]'))
  check('dialog escape', await page.evaluate(() => document.activeElement?.classList.contains('tb-btn') && document.activeElement?.hasAttribute('data-demo')), 'Escape did not restore focus to the dialog trigger')
  check('dialog escape', await page.evaluate(() => document.querySelector('.tb-dialog-host small')?.textContent === 'Cancelled'), 'Escape did not report the cancelled result')

  await page.goto(`${base}/b/asset-swap`)
  await page.waitForSelector('.swp-coin')
  await page.locator('.swp-coin').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.classList.contains('swp-pick-row'))
  check('asset swap focus', await page.evaluate(() => document.querySelector('[role="dialog"]') !== null), 'asset picker did not receive initial focus')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.classList.contains('swp-coin'))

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
  await page.keyboard.press('Tab')
  check('mobile focus', (await read()).cls.includes('nav-toggle'), 'Tab did not contain focus within the menu controls')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.mobile-nav', { state: 'detached' })
  check('mobile focus', (await read()).cls.includes('nav-toggle'), 'Escape did not restore focus to the menu toggle')
}, { viewport: { width: 390, height: 844 } })

await scenario('mobile menu releases focus on desktop resize', (page) => checkMenuResize(page, base), { viewport: { width: 940, height: 900 } })
await scenario('lazy route hash scroll reaches the anchor after mount', async (page) => {
  await page.goto(`${base}/open-source`)
  await page.waitForSelector('#privacy')
  await page.waitForFunction(() => {
    const el = document.getElementById('privacy')
    if (!el) return false
    const top = el.getBoundingClientRect().top
    return top > -40 && top < 300
  }, null, { timeout: 6000 })
})
await scenario('vendored accessibility patches survive tab remounts', async (page) => {
  await page.goto(`${base}/b/picker`)
  await waitForPreview(page, 'picker')
  const patched = () => page.waitForFunction(() => document.querySelector('.stage-frame[data-slug="picker"] .pik-card[role="listbox"]')?.getAttribute('aria-label') === 'Assign people', null, { timeout: 4000 })
  await patched()
  await page.locator('#bench-tab-code').click()
  await page.locator('#bench-panel-code').waitFor()
  await page.locator('#bench-tab-preview').click()
  await page.waitForSelector('.stage-frame[data-slug="picker"] .pik-card[role="listbox"]')
  await patched()
})
await scenario('route metadata matches real routes', (page) => checkRouteMeta(page, base))

const contrastReady = (page, slug) => page.locator(`.stage-frame[data-slug="${slug}"] .tb-${slug === 'progress-button' ? 'pbtn' : slug === 'hold-button' ? 'hold' : slug === 'dialog' ? 'dialog-host' : 'combo'}`).waitFor()
await scenario('compiled app boots with its design defaults', async () => {
  try { await checkCompilerDefaults(browser) } catch (e) { fail('compiled app defaults', e.message) }
})
await scenario('public onboarding states access gates', (page) => checkOnboarding(page, base), { init: clipboardInit })
await scenario('public onboarding states access gates at 320px', (page) => checkOnboarding(page, base), { init: clipboardInit, viewport: { width: 320, height: 568 } })
await scenario('combobox keeps the active option visible', (page) => checkCombobox(page, base))
await scenario('status contrast dark', (page) => checkStatusContrast(page, base, contrastReady, 'dark'), { init: `localStorage.setItem('tacto-theme', 'dark')` })
await scenario('progress fill sweeps during work', (page) => checkProgressFill(page, base))

await scenario('source bundle defers until first use', async (page) => {
  const bundleHits = []
  page.on('request', (r) => { if (r.url().endsWith('/r/prompt-box.json')) bundleHits.push(r.url()) })
  await page.goto(`${base}/b/prompt-box`)
  await waitForPreview(page, 'prompt-box')
  await page.waitForTimeout(500)
  check('no bundle on mount', bundleHits.length === 0, `fetched ${bundleHits.length} times before any use`)
  const loaded = page.waitForResponse((r) => r.url().endsWith('/r/prompt-box.json'), { timeout: 5000 })
  await page.getByRole('tab', { name: 'Code' }).click()
  await loaded
  await page.getByRole('tab', { name: 'Agent context' }).click()
  await page.waitForTimeout(400)
  check('bundle fetched once on demand', bundleHits.length === 1, `fetched ${bundleHits.length} times`)
})
await scenario('status contrast light', (page) => checkStatusContrast(page, base, contrastReady, 'light'), { init: `localStorage.setItem('tacto-theme', 'light')` })

await scenario('hold cancellation normal', (page) => checkHoldButton(page, base))
await scenario('hold cancellation reduced', (page) => checkHoldButton(page, base), { reducedMotion: true })

// The site-wide stylesheet freezes every animation under reduced motion, so this negative browser check
// cannot isolate the installed blocks.css regression; the static unit test is the real regression guard.
await scenario('reduced motion freezes CSS animations', async (page) => {
  await page.goto(`${base}/b/prompt-box`)
  await page.waitForSelector('.bench-bar')
  const animations = await page.evaluate(() => [...document.querySelectorAll('body *')].map((el) => getComputedStyle(el).animationName).filter((name) => name !== 'none'))
  check('reduced motion', animations.length === 0, `active CSS animations: ${animations.slice(0, 8).join(', ')}`)
}, { viewport: { width: 1440, height: 900 }, reducedMotion: true })

await scenario('normal motion preserves shared CSS animations', async (page) => {
  await page.goto(`${base}/b/stream-text`)
  await waitForPreview(page, 'stream-text')
  const shimmer = page.locator('.tb-shimmer')
  await shimmer.waitFor({ state: 'visible', timeout: 2000 })
  assert.equal(await shimmer.evaluate((el) => getComputedStyle(el).animationName), 'tb-shimmer')
  const caret = page.locator('.tb-caret')
  await caret.waitFor({ state: 'visible', timeout: 5000 })
  assert.equal(await caret.evaluate((el) => getComputedStyle(el).animationName), 'tb-blink')
})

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

const axeRoutes = ['/', '/blocks', '/blocks?recipe=agent-console', '/b/prompt-box', '/b/context-meter', '/b/border-beam', '/docs', '/changelog', '/cloud']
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
