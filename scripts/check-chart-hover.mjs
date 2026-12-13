import assert from 'node:assert/strict'

export async function checkChartHover(page, slug) {
  const line = slug === 'line-chart'
  const selector = `.stage-frame[data-slug="${slug}"]`
  const frame = page.locator(selector)
  const chart = frame.locator('.tb-chart')
  const input = page.locator('.inspector label').filter({ hasText: line ? 'Points' : 'Bars' }).locator('input[type="range"]')
  const [initial, min, max] = line ? [12, 5, 30] : [7, 4, 12]
  const mounted = await chart.elementHandle()

  const snapshot = () => frame.evaluate((root) => {
    const chart = root.querySelector('.tb-chart')
    const alert = root.querySelector('[role="alert"]')?.textContent ?? null
    if (!chart) return { missing: true, alert, header: '', cells: [], bars: [], guide: null, dot: null }
    const cells = [...chart.querySelectorAll('table.tb-sr tbody td')].map((td) => td.textContent)
    const guide = chart.querySelector('.tb-line-guide')
    const dot = chart.querySelector('.tb-line-dot')
    return {
      missing: false,
      alert,
      header: chart.querySelector('header strong')?.textContent ?? '',
      cells,
      bars: [...chart.querySelectorAll('.tb-bar')].map((b) => b.getAttribute('data-on') === 'true'),
      guide: guide ? { x1: guide.getAttribute('x1'), x2: guide.getAttribute('x2'), opacity: Number(getComputedStyle(guide).opacity) } : null,
      dot: dot ? { cx: dot.getAttribute('cx'), cy: dot.getAttribute('cy') } : null,
    }
  })

  const oracle = (cells, count, index) => {
    if (index !== null) return index
    if (line) return count - 1
    const values = cells.map((c) => Number(c.replaceAll(',', '')))
    return values.indexOf(Math.max(...values))
  }

  const settled = ({ selector: sel, count, index, line: isLine }) => {
    const root = document.querySelector(sel)
    const chart = root?.querySelector('.tb-chart')
    if (!chart) return false
    const cells = [...chart.querySelectorAll('table.tb-sr tbody td')].map((td) => td.textContent)
    if (cells.length !== count) return false
    const header = chart.querySelector('header strong')?.textContent ?? ''
    if (!header || /NaN|Infinity/.test(header)) return false
    let expected = index
    if (expected === null) {
      if (isLine) expected = count - 1
      else {
        const values = cells.map((c) => Number(c.replaceAll(',', '')))
        expected = values.indexOf(Math.max(...values))
      }
    }
    if (header !== cells[expected]) return false
    if (isLine) {
      const guide = chart.querySelector('.tb-line-guide')
      const dot = chart.querySelector('.tb-line-dot')
      if (!guide || !dot) return false
      for (const [el, attrs] of [[guide, ['x1', 'x2']], [dot, ['cx', 'cy']]]) {
        for (const a of attrs) if (!Number.isFinite(Number(el.getAttribute(a)))) return false
      }
      const opacity = Number(getComputedStyle(guide).opacity)
      if (index === null ? opacity > 0.05 : opacity < 0.95) return false
    } else {
      const on = [...chart.querySelectorAll('.tb-bar')].filter((b) => b.getAttribute('data-on') === 'true')
      if (on.length !== 1 || [...chart.querySelectorAll('.tb-bar')].indexOf(on[0]) !== expected) return false
    }
    return true
  }

  const verify = async (count, index = null) => {
    let snap
    try {
      await page.waitForFunction(settled, { selector, count, index, line }, { timeout: 5000 })
    } catch {
      snap = await snapshot()
      throw new Error(`verify ${slug}(${count}, ${index}) timeout: header=${JSON.stringify(snap.header)} rows=${snap.cells.length} missing=${snap.missing} alert=${JSON.stringify(snap.alert)}`)
    }
    snap = await snapshot()
    assert.equal(snap.alert, null, 'preview alert visible')
    assert.equal(snap.missing, false, 'chart missing')
    assert.ok(count > 0)
    assert.equal(snap.cells.length, count, `row count: ${snap.cells.length} !== ${count}`)
    assert.ok(!/NaN|Infinity/.test([snap.header, ...snap.cells].join(' ')), `NaN/Infinity in ${snap.header}`)
    const expected = oracle(snap.cells, count, index)
    assert.equal(snap.header, snap.cells[expected], `header ${snap.header} !== row ${expected} ${snap.cells[expected]}`)
    if (line) {
      assert.ok(snap.guide && snap.dot, 'missing guide or dot')
      for (const v of [snap.guide.x1, snap.guide.x2, snap.dot.cx, snap.dot.cy]) assert.ok(Number.isFinite(Number(v)), `non-finite coordinate ${v}`)
      if (index === null) assert.ok(snap.guide.opacity < 0.05, `guide visible at rest: ${snap.guide.opacity}`)
      else assert.ok(snap.guide.opacity > 0.95, `guide not fully visible: ${snap.guide.opacity}`)
    } else {
      assert.deepEqual(snap.bars.map((on, i) => (on ? i : -1)).filter((i) => i >= 0), [expected], 'active bars')
    }
    assert.ok(await mounted.evaluate((element) => element.isConnected), 'chart was remounted')
    return snap
  }

  const moveLine = (ratio) => frame.locator('svg.tb-line').evaluate((el, r) => {
    const rect = el.getBoundingClientRect()
    el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, isPrimary: true, pointerType: 'mouse', pointerId: 1, clientX: rect.left + rect.width * r, clientY: rect.top + rect.height / 2 }))
  }, ratio)
  const overBar = (i) => frame.locator('.tb-bar-col').nth(i).evaluate((el) => {
    const rect = el.getBoundingClientRect()
    el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, cancelable: true, isPrimary: true, pointerType: 'mouse', pointerId: 1, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }))
  })
  const leave = () => frame.locator(line ? 'svg.tb-line' : '.tb-bars').first().evaluate((el) => {
    el.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, cancelable: true, isPrimary: true, pointerType: 'mouse', pointerId: 1, relatedTarget: null }))
  })
  const shrink = async (minimum) => {
    await input.press('Home')
    await page.waitForFunction(({ selector: sel, count }) => {
      const chart = document.querySelector(`${sel} .tb-chart`)
      return chart ? chart.querySelectorAll('table.tb-sr tbody td').length === count : false
    }, { selector, count: minimum }, { timeout: 5000 })
    assert.ok(await input.evaluate((el) => document.activeElement === el), 'range lost focus after shrink')
    assert.equal(await input.inputValue(), String(minimum))
  }

  await verify(initial)
  if (line) {
    await moveLine(10 / 11)
    const at10 = await verify(initial, 10)
    assert.notEqual(at10.cells[10], at10.cells[11], 'row 10 must differ from the resting last sample')
    await moveLine(0.999)
    await verify(initial, 11)
    await moveLine(10 / 11)
    await verify(initial, 10)
  } else {
    await overBar(initial - 1)
    const atLast = await verify(initial, initial - 1)
    const values = atLast.cells.map((c) => Number(c.replaceAll(',', '')))
    assert.notEqual(values.indexOf(Math.max(...values)), initial - 1, 'last bar must not be the initial peak')
  }

  await shrink(min)
  await verify(min)

  await input.press('End')
  await verify(max)

  if (line) {
    await moveLine(0.001)
    await verify(max, 0)
  } else {
    await overBar(0)
    await verify(max, 0)
  }
  await shrink(min)
  await verify(min, 0)

  await leave()
  await verify(min)

  if (line) {
    await moveLine(1.5)
    await verify(min, min - 1)
    await moveLine(-0.5)
    await verify(min, 0)
  }
}
