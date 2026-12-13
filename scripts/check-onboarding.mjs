import assert from 'node:assert/strict'

const tabText = (page, tab) => page.evaluate((t) => {
  const panel = document.querySelector(t === 'home' ? '#qs-panel' : '#dq-panel')
  return {
    code: panel?.querySelector('code')?.textContent ?? '',
    prompt: panel?.querySelector('.command-prompt') !== null,
    note: panel?.textContent ?? '',
  }
}, tab)

export async function checkOnboarding(page, base) {
  await page.goto(`${base}/`)
  const skillBytes = await page.evaluate(async (url) => {
    const res = await fetch(url)
    return { status: res.status, type: res.headers.get('content-type') ?? '', head: (await res.text()).slice(0, 40) }
  }, `${base}/skill.md`)
  assert.equal(skillBytes.status, 200, '/skill.md must resolve publicly')
  assert.ok(skillBytes.head.startsWith('---\nname: tacto'), '/skill.md must serve the exact guide bytes')

  await page.locator('#qs-tab-cli').waitFor()
  const pick = async (id) => {
    await page.locator(`#${id}`).click()
    await page.waitForFunction((tab) => document.getElementById(tab)?.getAttribute('aria-selected') === 'true', id)
  }

  await pick('qs-tab-cli')
  let now = await tabText(page, 'home')
  assert.equal(now.code, `npx shadcn@latest add ${base}/r/prompt-box.json`, 'home cli tab')
  assert.equal(now.prompt, true, 'the shadcn command is shell input and keeps its prompt')

  await page.locator('#qs-tab-cli').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'qs-tab-skill', 'arrow key roving across quickstart tabs')

  await pick('qs-tab-skill')
  now = await tabText(page, 'home')
  assert.equal(now.code, `${base}/skill.md`, `home skill tab must copy the public guide URL, got ${now.code}`)
  assert.equal(now.prompt, false, 'a URL is not shell input and must not carry a dollar prompt')
  assert.ok(now.note.includes('.agents/skills/tacto/SKILL.md'), 'home skill tab must explain the local destination')

  await pick('qs-tab-mcp')
  now = await tabText(page, 'home')
  assert.equal(now.code, `${base}/api/mcp`, 'home MCP tab')
  assert.equal(now.prompt, false, 'the HTTP endpoint is not a standalone install command')

  const copyButton = page.locator('#qs-panel .command-copy')
  await copyButton.focus()
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('command-copy')), true, 'copy button must be keyboard focusable')
  const copiesBefore = await page.evaluate(() => window.__copies?.length ?? 0)
  await page.keyboard.press('Enter')
  const copied = await page.evaluate(() => window.__copies?.at(-1) ?? null)
  assert.ok(copied !== null && (await page.evaluate(() => window.__copies.length)) === copiesBefore + 1, 'keyboard copy did not reach the clipboard fixture')
  assert.equal(copied, `${base}/api/mcp`, 'copied text must be exactly the panel content without a prompt')

  await page.goto(`${base}/docs`)
  await page.locator('#dq-tab-cli').waitFor()
  const dpick = async (id) => {
    await page.locator(`#${id}`).click()
    await page.waitForFunction((tab) => document.getElementById(tab)?.getAttribute('aria-selected') === 'true', id)
  }
  await dpick('dq-tab-skill')
  now = await tabText(page, 'docs')
  assert.equal(now.code, `${base}/skill.md`, 'docs skill tab must copy the public guide URL')
  assert.equal(now.prompt, false, 'docs skill URL is not shell input')
  assert.ok(now.note.includes('.agents/skills/tacto/SKILL.md'), 'docs skill tab must explain the local destination')

  await dpick('dq-tab-stdio')
  now = await tabText(page, 'docs')
  assert.equal(now.code, 'npx -y github:sfaaf131/bali mcp', 'docs stdio command')
  assert.equal(now.prompt, true, 'stdio is shell input when accessible')
  assert.ok(/requires repository access/i.test(now.note), 'docs stdio tab must state the access prerequisite')

  const inventory = await page.evaluate(() => {
    const row = (label) => {
      const el = [...document.querySelectorAll('.docs-res')].find((p) => p.textContent.startsWith(label))
      return el ? [...el.querySelectorAll('code')].map((c) => c.textContent) : null
    }
    return { resources: row('Resources:'), templates: row('Resource templates:'), prompts: row('Prompts:') }
  })
  assert.equal(inventory.resources?.length, 9, `docs must list nine literal resources, got ${JSON.stringify(inventory.resources)}`)
  assert.ok(!inventory.resources.some((r) => r.includes('{')), 'literal resources must not include templates')
  assert.equal(inventory.templates?.length, 2, 'docs must list the two resource templates separately')
  assert.equal(inventory.prompts?.length, 3, 'docs must list three prompts')
  assert.deepEqual(inventory.templates?.sort(), ['tacto://block/{slug}', 'tacto://dna/{skin}'].sort(), 'template URIs')

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.equal(overflow, 0, `horizontal overflow at this width: ${overflow}px`)
}
