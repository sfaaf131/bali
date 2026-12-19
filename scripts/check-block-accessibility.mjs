import assert from 'node:assert/strict'

const CHANNELS = /^(?:rgb\((\d+),\s*(\d+),\s*(\d+)\)|color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\))$/

export function parseColor(value) {
  const match = CHANNELS.exec(value.trim())
  assert.ok(match, `unparseable color: ${value}`)
  if (match[1] !== undefined) return { channels: [match[1], match[2], match[3]].map(Number), alpha: 1 }
  return { channels: [match[4], match[5], match[6]].map((v) => Number(v) * 255), alpha: match[7] === undefined ? 1 : Number(match[7]) }
}

const luminance = (channels) => {
  const linear = channels.map((v) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function ratio(fgValue, bgValue, underValue) {
  const fg = parseColor(fgValue)
  let bg = parseColor(bgValue)
  if (bg.alpha < 1) {
    assert.ok(underValue, 'compositing requires the color underneath')
    const under = parseColor(underValue)
    bg = { channels: bg.channels.map((v, i) => bg.alpha * v + (1 - bg.alpha) * under.channels[i]), alpha: 1 }
  }
  const [a, b] = [luminance(fg.channels), luminance(bg.channels)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

const paint = (page, frameSelector, target, background, under) => page.evaluate(({ frameSelector: sel, target: t, background: bg, under: u }) => {
  const frame = document.querySelector(sel)
  return {
    color: getComputedStyle(frame.querySelector(t)).color,
    background: getComputedStyle(frame.querySelector(bg)).backgroundColor,
    under: u ? getComputedStyle(frame.querySelector(u)).backgroundColor : null,
  }
}, { frameSelector, target, background, under })

async function expectContrast(page, frameSelector, target, background, under, label) {
  const { color, background: bg, under: base } = await paint(page, frameSelector, target, background, under)
  const value = ratio(color, bg, base)
  assert.ok(value >= 4.5, `${label}: ${value.toFixed(2)}:1 for ${color} on ${bg}${base ? ` over ${base}` : ''}`)
  return { color, background: bg }
}

export async function checkStatusContrast(page, base, ready, mode) {
  const frame = (slug) => `.stage-frame[data-slug="${slug}"]`

  await page.goto(`${base}/b/dialog`)
  await ready(page, 'dialog')
  await page.locator(`${frame('dialog')} [data-demo]`).click()
  await page.locator(`${frame('dialog')} .tb-btn-danger`).waitFor()
  await expectContrast(page, frame('dialog'), '.tb-btn-danger', '.tb-btn-danger', null, `dialog danger ${mode}`)
  await page.keyboard.press('Escape')

  await page.goto(`${base}/b/hold-button`)
  await ready(page, 'hold-button')
  const hold = page.locator(`${frame('hold-button')} .tb-hold`)
  await hold.focus()
  await page.keyboard.down(' ')
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('tb-hold')), true, 'hold did not keep focus')
  await expectContrast(page, frame('hold-button'), '.tb-hold-fill-face', '.tb-hold-fill', null, `hold in-progress ${mode}`)
  await page.waitForSelector(`${frame('hold-button')} .tb-hold[data-done='true']`, { timeout: 4000 })
  await page.keyboard.up(' ')
  await expectContrast(page, frame('hold-button'), '.tb-hold-fill-face', '.tb-hold-fill', null, `hold completed ${mode}`)

  await page.goto(`${base}/b/progress-button`)
  await ready(page, 'progress-button')
  await page.locator(`${frame('progress-button')} .tb-pbtn`).click()
  await page.waitForSelector(`${frame('progress-button')} .tb-pbtn-fill`)
  await page.waitForSelector(`${frame('progress-button')} .tb-pbtn[data-state='busy']`)
  assert.ok(await page.locator(`${frame('progress-button')} .tb-pbtn-fill`).count() === 1, 'busy fill missing')
  const busy = await expectContrast(page, frame('progress-button'), '.tb-pbtn > span', '.tb-pbtn-fill', '.tb-pbtn', `progress busy ${mode}`)
  assert.ok(parseColor(busy.background).alpha < 1, 'busy fill must be translucent for the composite measurement to be honest')
  await page.waitForSelector(`${frame('progress-button')} .tb-pbtn[data-state='done']`, { timeout: 4000 })
  await expectContrast(page, frame('progress-button'), '.tb-pbtn > span', '.tb-pbtn', null, `progress done ${mode}`)
}

export async function checkCombobox(page, base) {
  await page.goto(`${base}/b/combobox`)
  const frame = page.locator('.stage-frame[data-slug="combobox"]')
  const input = frame.locator('input[role="combobox"]')
  await input.click()
  const list = frame.locator('ul[role="listbox"]')
  await list.waitFor()
  const rows = list.locator('li[role="option"]')
  assert.equal(await rows.count(), 8, 'combobox fixture must keep eight options')

  const state = () => frame.evaluate((root) => {
    const combo = root.querySelector('input[role="combobox"]')
    const ul = root.querySelector('ul[role="listbox"]')
    const active = ul.querySelector('[data-active="true"]')
    const row = active?.getBoundingClientRect()
    const box = ul.getBoundingClientRect()
    return {
      descendant: combo.getAttribute('aria-activedescendant'),
      inputFocused: document.activeElement === combo,
      scrollY: window.scrollY,
      activeVisible: row ? row.top >= box.top - 1 && row.bottom <= box.bottom + 1 : null,
      activeText: active?.textContent ?? null,
    }
  })
  const settle = async (suffix) => {
    await page.waitForFunction((expected) => {
      const combo = document.querySelector('.stage-frame[data-slug="combobox"] input[role="combobox"]')
      return combo?.getAttribute('aria-activedescendant')?.endsWith(expected)
    }, suffix, { timeout: 3000 })
    await page.waitForFunction(() => {
      const ul = document.querySelector('.stage-frame[data-slug="combobox"] ul[role="listbox"]')
      if (!ul) return false
      const probe = ul.querySelector('[data-active="true"]') ?? ul
      const now = probe.getBoundingClientRect().top + ul.getBoundingClientRect().bottom + ul.scrollTop
      const settled = window.__comboProbe === now
      window.__comboProbe = now
      return settled
    }, null, { timeout: 4000, polling: 100 })
  }

  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowDown')
  await settle('-opt-7')
  let now = await state()
  assert.ok(now.descendant?.endsWith('-opt-7'), `active descendant after 7 ArrowDown: ${now.descendant}`)
  assert.equal(now.inputFocused, true, 'input lost focus while navigating')
  assert.equal(now.activeVisible, true, `active option 7 not fully visible: ${JSON.stringify(now)}`)
  assert.equal(now.scrollY, 0, 'window scrolled')

  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowUp')
  await settle('-opt-0')
  now = await state()
  assert.ok(now.descendant?.endsWith('-opt-0'), `active descendant after 7 ArrowUp: ${now.descendant}`)
  assert.equal(now.activeVisible, true, `active option 0 not fully visible: ${JSON.stringify(now)}`)

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await settle('-opt-2')
  await input.fill('infra')
  assert.equal(await rows.count(), 1, 'filtering did not narrow to one option')
  await settle('-opt-0')
  now = await state()
  assert.equal(now.activeVisible, true, 'filtered active option not visible')
  await page.keyboard.press('Enter')
  assert.equal(await input.getAttribute('placeholder'), 'infra', 'Enter must pick the filtered option')
  await page.waitForFunction(() => !document.querySelector('.stage-frame[data-slug="combobox"] ul[role="listbox"]'))
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
  await input.click()
  await list.waitFor()
  await page.keyboard.press('Enter')
  assert.equal(await input.getAttribute('placeholder'), 'infra', 'reopening must keep the picked option active on Enter')
  await page.keyboard.press('Escape')

  await input.fill('zzzz')
  assert.equal(await rows.count(), 0)
  assert.ok(await frame.locator('.tb-combo-none').isVisible(), 'empty state missing')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('.stage-frame[data-slug="combobox"] ul[role="listbox"]'))
  assert.equal(await frame.evaluate((root) => document.activeElement === root.querySelector('input[role="combobox"]')), true, 'Escape must not blur the input')
  await page.keyboard.press('ArrowDown')
  await list.waitFor()
  await input.fill('')
  assert.equal(await rows.count(), 8, 'reopen did not restore all options')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.equal(await input.getAttribute('placeholder'), 'store-api', 'Enter did not pick the active option')

  await input.fill('inf')
  await page.waitForFunction(() => document.querySelector('.stage-frame[data-slug="combobox"] ul[role="listbox"] [data-active="true"]')?.textContent?.includes('infra'))
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
  await page.waitForFunction(() => !document.querySelector('.stage-frame[data-slug="combobox"] ul[role="listbox"]'))
  await input.focus()
  await list.waitFor()
  now = await state()
  assert.ok(now.descendant?.endsWith('-opt-0'), `refocus with filter text must keep an in-range active option: ${now.descendant}`)
  assert.equal(now.activeText?.trim(), 'infra', 'refocus must highlight the filtered option')
  await page.keyboard.press('Enter')
  assert.equal(await input.getAttribute('placeholder'), 'infra', 'Enter after refocus must pick the visible filtered option')
}

// Mount animations must play inside the workbench: a first-render AnimatePresence child freezes
// `initial: false` for its whole subtree, so regressions silently kill every block entrance.
export async function checkProgressFill(page, base) {
  await page.goto(`${base}/b/progress-button`)
  await page.locator('.stage-frame[data-slug="progress-button"] .tb-pbtn').waitFor()
  await page.locator('.stage-frame[data-slug="progress-button"] .tb-pbtn').click()
  await page.waitForTimeout(500)
  const mid = await page.evaluate(() => {
    const fill = document.querySelector('.tb-pbtn-fill')
    if (!fill) return null
    return { ratio: fill.getBoundingClientRect().width / fill.closest('.tb-pbtn').getBoundingClientRect().width, anims: fill.getAnimations().length }
  })
  assert.ok(mid, 'fill mounts during busy')
  assert.ok(mid.ratio > 0.05 && mid.ratio < 0.9, `fill sweep must progress over time, got ratio ${mid.ratio.toFixed(2)} at 500ms`)
  assert.ok(mid.anims >= 1, `fill sweep must run as an active animation, got ${mid.anims}`)
  await page.waitForFunction(() => document.querySelector('.tb-pbtn')?.dataset.state === 'done', null, { timeout: 3000 })
}
