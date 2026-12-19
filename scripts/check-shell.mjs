import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveSiteOrigin } from './dna-runtime.mjs'

const blockCount = JSON.parse(readFileSync(new URL('../public/r/catalog.json', import.meta.url), 'utf8')).items.length

const activeText = (page) => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')

export async function checkMenuResize(page, base) {
  await page.goto(`${base}/`)
  await page.waitForSelector('.nav-toggle', { state: 'visible' })
  await page.click('.nav-toggle')
  await page.waitForSelector('.mobile-nav')
  assert.equal(await activeText(page), 'Blocks', 'opening the menu did not focus the first link')
  await page.keyboard.press('Tab')
  assert.equal(await activeText(page), 'Docs', 'Tab did not reach the Docs link inside the menu')

  await page.setViewportSize({ width: 941, height: 900 })
  await page.waitForSelector('.mobile-nav', { state: 'detached' })
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Docs', null, { timeout: 2000 })
  const afterResize = await page.evaluate(() => ({
    veil: !!document.querySelector('.mobile-nav-veil'),
    expanded: document.querySelector('.nav-toggle')?.getAttribute('aria-expanded'),
    toggleVisible: document.querySelector('.nav-toggle')?.checkVisibility() ?? false,
    activeText: document.activeElement?.textContent?.trim() ?? '',
    activeVisible: document.activeElement instanceof HTMLElement ? document.activeElement.checkVisibility() : false,
    activeInDesktopNav: !!document.activeElement?.closest?.('.nav'),
  }))
  assert.equal(afterResize.veil, false, 'veil survives the desktop resize')
  assert.equal(afterResize.expanded, 'false', 'toggle did not collapse')
  assert.equal(afterResize.toggleVisible, false, 'hidden toggle still visible at desktop width')
  assert.equal(afterResize.activeText, 'Docs', `focus did not move to the desktop Docs link: ${afterResize.activeText}`)
  assert.equal(afterResize.activeInDesktopNav, true, 'focus is not inside the desktop navigation')
  assert.equal(afterResize.activeVisible, true, 'focus landed on an invisible element')

  await page.keyboard.press('Tab')
  const cloudTab = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
  assert.equal(cloudTab, 'Cloud', `Tab skipped the Cloud link after resize: ${cloudTab}`)
  await page.keyboard.press('Tab')
  const tabbed = await page.evaluate(() => ({ search: document.activeElement?.className.includes('search') ?? false, text: document.activeElement?.textContent?.trim() ?? '' }))
  assert.equal(tabbed.search, true, `Tab did not move freely to search: ${tabbed.text}`)

  await page.setViewportSize({ width: 940, height: 900 })
  await page.waitForFunction(() => !document.querySelector('.mobile-nav') && !document.querySelector('.mobile-nav-veil'))
  assert.equal(await page.locator('.mobile-nav').count(), 0, 'menu reopened by itself when returning to mobile width')

  await page.click('.nav-toggle')
  await page.waitForSelector('.mobile-nav')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.mobile-nav', { state: 'detached' })
  assert.equal(await page.evaluate(() => document.activeElement?.className.includes('nav-toggle')), true, 'Escape did not restore focus to the toggle')

  const probe = await page.evaluate(() => { const el = document.querySelector('.search'); el.focus(); return el.className })
  assert.ok(probe.includes('search'), 'could not focus the search probe')
  for (const width of [941, 940]) await page.setViewportSize({ width, height: 900 })
  await page.waitForFunction(() => document.querySelector('.nav-toggle') && getComputedStyle(document.querySelector('.nav-toggle')).display !== 'none')
  assert.equal(await page.evaluate(() => document.activeElement?.className.includes('search')), true, 'resizing with a closed menu stole focus')
}

const readMeta = (page) => page.evaluate(() => ({
  title: document.title,
  robots: document.querySelector('meta[name="robots"]')?.content ?? null,
  description: document.querySelector('meta[name="description"]')?.content ?? null,
  og: document.querySelector('meta[property="og:title"]')?.content ?? null,
  canonical: document.querySelector('link[rel="canonical"]')?.href ?? null,
  h1: document.querySelector('h1')?.textContent ?? '',
}))

async function expectMeta(page, url, expected) {
  await page.goto(url)
  await page.waitForSelector('h1')
  await page.waitForFunction((title) => document.title === title, expected.title)
  const meta = await readMeta(page)
  assert.equal(meta.title, expected.title, `${url} title`)
  assert.equal(meta.robots, expected.robots, `${url} robots`)
  if (typeof expected.h1 === 'string') assert.equal(meta.h1, expected.h1, `${url} h1`)
  assert.equal(meta.og, expected.title, `${url} og:title`)
  assert.equal(meta.description, expected.description, `${url} description`)
  if (expected.canonical) assert.equal(meta.canonical, expected.canonical, `${url} canonical`)
  else assert.equal(meta.canonical, null, `${url} must not carry a canonical link`)
  return meta
}

export async function checkRouteMeta(page, base) {
  const canonicalBase = resolveSiteOrigin(process.env)
  const notFound = {
    title: 'Page not found — Tacto', robots: 'noindex,follow', h1: 'Page not found',
    description: 'The page you are looking for does not exist on Tacto.', canonical: null,
  }
  for (const path of ['/b/prompt-box/extra', '/docs-old', '/blocksfoo', '/novedades/extra', '/BLOCKS', '/Blocks']) {
    await expectMeta(page, `${base}${path}`, notFound)
  }
  await expectMeta(page, `${base}/b/not-a-block`, { ...notFound, h1: 'Block not found' })
  await expectMeta(page, `${base}/b/PROMPT-BOX`, { ...notFound, h1: 'Block not found' })

  await page.goto(`${base}/b/prompt-box/extra`)
  await page.waitForSelector('h1')
  await page.click('a:text-is("Explore blocks")')
  await page.waitForFunction(() => location.pathname === '/blocks' && document.title === 'Blocks — Tacto')
  let meta = await readMeta(page)
  assert.equal(meta.robots, 'index,follow', 'catalog robots')
  assert.ok(meta.canonical?.endsWith('/blocks'), `catalog canonical: ${meta.canonical}`)
  await page.goBack()
  await page.waitForFunction(() => document.title === 'Page not found — Tacto')
  meta = await readMeta(page)
  assert.equal(meta.robots, 'noindex,follow', 'returning to the 404 did not restore noindex')
  assert.equal(meta.canonical, null, 'returning to the 404 did not remove the canonical')

  meta = await expectMeta(page, `${base}/b/prompt-box`, {
    title: 'Prompt box — Tacto', robots: 'index,follow', h1: 'Prompt box',
    description: 'Chat input that grows with the text, with a model picker, attachments and a button that flips from send to stop.', canonical: `${canonicalBase}/b/prompt-box`,
  })
  assert.equal(meta.og, 'Prompt box — Tacto', 'block og:title')

  await expectMeta(page, `${base}/docs/`, {
    title: 'Documentation — Tacto', robots: 'index,follow',
    description: 'Install blocks via CLI in seconds, connect your coding agent over MCP, and audit every file.', canonical: `${canonicalBase}/docs`,
  })

  await expectMeta(page, `${base}/blocks/`, {
    title: 'Blocks — Tacto', robots: 'index,follow',
    description: `Full catalog of ${blockCount} interactive React blocks with live previews and CLI & MCP installation.`, canonical: `${canonicalBase}/blocks`,
  })

  await expectMeta(page, `${base}/b/prompt-box/`, {
    title: 'Prompt box — Tacto', robots: 'index,follow', h1: 'Prompt box',
    description: 'Chat input that grows with the text, with a model picker, attachments and a button that flips from send to stop.', canonical: `${canonicalBase}/b/prompt-box`,
  })

  await expectMeta(page, `${base}/cloud`, {
    title: 'Tacto Cloud — Optional saved specs', robots: 'index,follow', h1: 'Optional cloud memory',
    description: 'Optional Tacto Cloud accounts for private saved design specs, credits, and managed-generation billing foundations.', canonical: `${canonicalBase}/cloud`,
  })

  meta = await expectMeta(page, `${base}/b/prompt%2Dbox`, {
    title: 'Prompt box — Tacto', robots: 'index,follow',
    description: 'Chat input that grows with the text, with a model picker, attachments and a button that flips from send to stop.', canonical: `${canonicalBase}/b/prompt-box`,
  })
  assert.equal(meta.h1, 'Prompt box', 'encoded slug did not render the block')

  await page.goto(`${base}/bloques?q=code`)
  await page.waitForFunction(() => location.pathname === '/blocks' && location.search === '?q=code')
  await page.waitForFunction(() => document.title === 'Blocks — Tacto')
  meta = await readMeta(page)
  assert.equal(meta.robots, 'index,follow', 'redirected catalog robots')

  await page.goto(`${base}/novedades`)
  await page.waitForFunction(() => location.pathname === '/changelog' && document.title === 'Changelog — Tacto')
  meta = await readMeta(page)
  assert.equal(meta.robots, 'index,follow', 'alias destination robots')
}
