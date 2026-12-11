import assert from 'node:assert/strict'

export async function checkHoldButton(page, base) {
  await page.clock.install({ time: new Date('2025-06-01T10:00:00Z') })
  await page.goto(`${base}/b/hold-button`)
  const button = page.locator('.stage-frame[data-slug="hold-button"] .tb-hold')
  await button.waitFor({ state: 'visible' })
  await page.clock.pauseAt(new Date('2025-06-01T11:00:00Z'))
  const tick = (ms) => page.clock.runFor(ms)
  await tick(500)
  await button.evaluate((el) => {
    el.dataset.completions = '0'
    new MutationObserver((records) => {
      records.forEach((r, i) => {
        const next = records[i + 1]?.oldValue ?? el.dataset.done
        if (r.oldValue === 'false' && next === 'true') el.dataset.completions = String(Number(el.dataset.completions) + 1)
      })
    }).observe(el, { attributes: true, attributeFilter: ['data-done'], attributeOldValue: true })
  })
  const focus = () => button.evaluate((el) => el.focus())
  const pointer = (...events) => button.evaluate((el, sequence) => {
    const { x, y, width, height } = el.getBoundingClientRect()
    for (const input of sequence) {
      const { type, ...options } = typeof input === 'string' ? { type: input } : input
      el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, isPrimary: true, pointerType: 'mouse', pointerId: 1,
        button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: x + width / 2, clientY: y + height / 2, ...options,
      }))
    }
  }, events)
  let completions = 0
  const expectState = async (name, done = false) => {
    const state = await button.evaluate((el) => [Number(el.dataset.completions), el.dataset.done, el.getAttribute('aria-label')])
    assert.deepEqual(state, [completions, String(done), done ? 'Deleted' : 'Hold to delete'], `${name}: ${JSON.stringify(state)}`)
  }
  const cancelled = async (name) => { await tick(1500); await expectState(name) }
  await pointer('pointerdown', 'pointerup')
  await cancelled('same-frame pointer release')
  await focus()
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await cancelled('same-frame key release')
  for (const type of ['pointerup', 'pointerout', 'pointercancel', 'lostpointercapture', 'pointermove']) {
    const pointerType = type === 'pointermove' ? 'touch' : 'mouse'
    await pointer({ type: 'pointerdown', pointerType })
    await tick(200)
    await pointer({ type, pointerType, clientX: -5, buttons: type === 'pointermove' ? 1 : 0 })
    await cancelled(type)
    await pointer({ type: 'pointerup', pointerType })
  }
  await focus()
  await page.keyboard.down('Space')
  await tick(200)
  await page.locator('#bench-tab-preview').evaluate((el) => el.focus())
  await page.keyboard.up('Space')
  await cancelled('element blur')
  await focus()
  await page.keyboard.down('Enter')
  await tick(200)
  await page.keyboard.press('Escape')
  await cancelled('Escape')
  await page.keyboard.up('Enter')
  for (const reason of ['window blur', 'hidden']) {
    await pointer('pointerdown')
    await tick(200)
    await page.evaluate((cause) => {
      if (cause === 'window blur') { window.dispatchEvent(new Event('blur')); return }
      const saved = Object.getOwnPropertyDescriptor(document, 'hidden')
      try {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        document.dispatchEvent(new Event('visibilitychange'))
      } finally {
        if (saved) Object.defineProperty(document, 'hidden', saved)
        else delete document.hidden
      }
    }, reason)
    await cancelled(reason)
    await pointer('pointerup')
  }
  await pointer({ type: 'pointerdown', button: 2, buttons: 2 })
  await cancelled('right click')
  await pointer({ type: 'pointerup', button: 2 })
  await pointer({ type: 'pointerdown', isPrimary: false, pointerId: 2 })
  await cancelled('secondary pointer')
  await pointer({ type: 'pointerup', isPrimary: false, pointerId: 2 })

  for (const name of ['restart', 'pointer', 'Enter', 'Space']) {
    const key = name === 'Enter' || name === 'Space'
    if (name === 'restart') {
      await pointer('pointerdown')
      await tick(600)
      await pointer('pointerup', 'pointerdown')
    } else if (key) {
      await focus()
      await page.keyboard.down(name)
    } else await pointer('pointerdown')
    await tick(400)
    if (key) await page.keyboard.down(name) // auto-repeat must not restart the hold
    if (key) await button.evaluate((el, other) => el.dispatchEvent(new KeyboardEvent('keyup', { key: other, bubbles: true, cancelable: true })), name === 'Space' ? 'Enter' : ' ')
    await pointer({ type: 'pointerup', pointerId: 2, isPrimary: false })
    await tick(name === 'restart' ? 400 : 600)
    await expectState(`${name} before threshold`)
    await tick(name === 'restart' ? 600 : 400)
    completions++
    await expectState(`${name} confirmed`, true)
    if (key) await page.keyboard.up(name)
    else await pointer('pointerup')
    await expectState(`${name} released`, true)
    await tick(1900)
    await expectState(`${name} reset`)
  }
}
