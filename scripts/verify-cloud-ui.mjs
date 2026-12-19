import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium } from 'playwright'
import { compileIntentToSpec, validateSpec } from './compiler-runtime.mjs'

const root = new URL('..', import.meta.url).pathname
const externalBase = process.env.TACTO_CLOUD_UI_BASE_URL?.replace(/\/$/, '')
const port = 4174
const base = externalBase ?? `http://127.0.0.1:${port}`
let server
let serverDone
if (!externalBase) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
  serverDone = new Promise((resolve) => server.once('exit', resolve))
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for vite preview.')), 10000)
    server.stdout.on('data', (chunk) => { if (String(chunk).includes('Local:')) { clearTimeout(timer); resolve() } })
    server.stderr.on('data', (chunk) => process.stderr.write(chunk))
    server.once('exit', () => { clearTimeout(timer); reject(new Error('vite preview exited before becoming ready.')) })
  })
  process.on('exit', () => { try { server.kill() } catch { /* already stopped */ } })
}

const slugs = new Set(JSON.parse(readFileSync(new URL('../public/r/catalog.json', import.meta.url), 'utf8')).items.map((item) => item.slug))
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'ui@example.com' }
const account = () => ({ userId: user.id, planId: 'community', monthlyCredits: 25, dailyCreditCap: 5, creditsRemaining: 25, creditsSpent: 0, charges: 0, cycleStartedAt: new Date().toISOString(), subscription: { planId: 'community', status: 'none', currentPeriodEnd: null, cancelAtPeriodEnd: false } })
const specs = []
const summaries = () => specs.map(({ spec: _spec, ...summary }) => summary)
const exportFor = (row) => {
  const sections = row.spec.pages?.[0]?.sections ?? []
  const blocks = [...new Set(sections.filter((section) => section.visible).flatMap((section) => section.blocks))].filter((slug) => /^[a-z0-9-]+$/.test(slug))
  const install = `npx shadcn@latest add ${blocks.map((slug) => `https://bali-six-ebon.vercel.app/r/${slug}.json`).join(' ')}`
  return {
    specId: row.id, name: row.name, revision: row.revision, install,
    files: {
      'src/App.tsx': 'export default function App() { return null }\n',
      'src/tokens.css': ':root { --bg: #ffffff; }\n',
      'tacto.spec.json': JSON.stringify(row.spec, null, 2),
      'tacto.dna.json': JSON.stringify({ $schema: 'https://www.designtokens.org/tr/2025.10/format/' }, null, 2),
      'AGENTS.md': `# ${row.name}\n\n\`\`\`bash\n${install}\n\`\`\`\n`,
    },
    validation: validateSpec(row.spec, slugs),
  }
}
let cloudEnabled = false
let signedIn = false
let deleted = false
const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 980 } })
await context.grantPermissions(['clipboard-read', 'clipboard-write'])
const page = await context.newPage()
const consoleErrors = []
const pageErrors = []
const externalRequests = []
page.on('console', (message) => { if (message.type() === 'error' && !message.text().includes('401 (Unauthorized)')) consoleErrors.push(message.text()) })
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('request', (request) => { if (!request.url().startsWith(base) && !request.url().startsWith('data:')) externalRequests.push(request.url()) })

await page.route('**/api/cloud', async (route) => {
  const body = route.request().postDataJSON()
  switch (body.action) {
    case 'status': return json(route, { enabled: cloudEnabled, configured: cloudEnabled, authentication: 'optional', transport: 'same-origin' })
    case 'session': return signedIn && !deleted ? json(route, { user, account: account(), specs: summaries() }) : json(route, { error: 'Sign in required.', code: 'auth-required' }, 401)
    case 'sign-up':
      if (!body.email || !body.password) return json(route, { error: 'Could not create the account.' }, 400)
      return json(route, { ok: true, confirmationRequired: true, user })
    case 'exchange-code':
      if (body.authCode !== 'confirm-code') return json(route, { error: 'That confirmation link expired or was already used. Sign in again.' }, 401)
      signedIn = true
      return json(route, { user, account: account(), specs: summaries() })
    case 'sign-in':
      if (body.email !== user.email || body.password !== 'correct horse battery staple') return json(route, { error: 'Invalid email or password.' }, 401)
      signedIn = true
      return json(route, { user, account: account(), specs: summaries() })
    case 'list-specs': return signedIn ? json(route, { specs: summaries() }) : json(route, { error: 'Sign in required.' }, 401)
    case 'save-spec': {
      const now = new Date().toISOString()
      if (body.specId !== undefined) {
        const row = specs.find((spec) => spec.id === body.specId)
        if (!row) return json(route, { error: 'Spec not found.' }, 404)
        if (row.revision !== body.expectedRevision) return json(route, { error: 'That spec changed since you loaded it. Reload and save again.', code: 'spec-conflict' }, 409)
        row.name = body.name ?? body.spec.name
        row.prompt = body.prompt ?? body.spec.prompt
        row.revision = body.expectedRevision + 1
        row.spec = { ...body.spec, revision: row.revision }
        row.updated_at = now
        return json(route, { ok: true, spec: row, validation: validateSpec(row.spec, slugs) })
      }
      const row = { id: crypto.randomUUID(), user_id: user.id, name: body.name ?? body.spec.name, prompt: body.prompt ?? body.spec.prompt, spec: body.spec, revision: body.spec.revision ?? 1, created_at: now, updated_at: now }
      specs.unshift(row)
      return json(route, { ok: true, spec: row, validation: validateSpec(row.spec, slugs) }, 201)
    }
    case 'get-spec': {
      const row = specs.find((spec) => spec.id === body.specId)
      return row ? json(route, { spec: row }) : json(route, { error: 'Spec not found.' }, 404)
    }
    case 'export-spec': {
      const row = specs.find((spec) => spec.id === body.specId)
      return row ? json(route, exportFor(row)) : json(route, { error: 'Spec not found.' }, 404)
    }
    case 'delete-spec': {
      const index = specs.findIndex((spec) => spec.id === body.specId)
      if (index === -1) return json(route, { error: 'Spec not found.' }, 404)
      specs.splice(index, 1)
      return json(route, { ok: true })
    }
    case 'delete-account':
      if (body.password !== 'correct horse battery staple') return json(route, { error: 'Password confirmation failed.', code: 'invalid-credentials' }, 401)
      deleted = true
      signedIn = false
      specs.length = 0
      return json(route, { ok: true })
    case 'sign-out':
      signedIn = false
      return json(route, { ok: true })
    default: return json(route, { error: `Unexpected mock action ${body.action}` }, 400)
  }
})
await page.route('**/api/engine', async (route) => {
  const body = route.request().postDataJSON()
  if (body.action !== 'compile-spec') return json(route, { error: 'Unexpected engine action' }, 400)
  const spec = compileIntentToSpec({ prompt: body.prompt, name: body.name })
  return json(route, { costUsd: 0, spec, validation: validateSpec(spec, slugs) })
})

try {
  await page.goto(`${base}/cloud`, { waitUntil: 'networkidle' })
  await page.waitForSelector('text=Cloud is not enabled in this deployment')
  assert.equal(await page.locator('input[type="email"]').count(), 0)

  cloudEnabled = true
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('text=Sign in to save specs')
  assert.equal(await page.locator('h1').textContent(), 'Optional cloud memory')
  assert.equal(await page.locator('input[type="email"]').count(), 1)
  if (process.env.TACTO_CLOUD_UI_SHOTS) await page.screenshot({ path: '/tmp/cloud-signed-out.jpg', type: 'jpeg', quality: 82, fullPage: true })

  // Sign-up asks for email confirmation; the confirmation link returns with ?code= and signs in.
  await page.click('.cloud-seg button:has-text("Create account")')
  await page.fill('input[type="email"]', user.email)
  await page.fill('input[type="password"]', 'correct horse battery staple')
  await page.click('form.cloud-form button[type="submit"]')
  await page.waitForSelector('text=Check your email and open the confirmation link in this browser.')
  assert.equal(signedIn, false)
  await page.goto(`${base}/cloud?code=confirm-code`, { waitUntil: 'networkidle' })
  await page.waitForSelector('text=Secure sign-in finished.')
  await page.waitForSelector('text=Compile a design spec')
  assert.equal(new URL(page.url()).pathname, '/cloud')
  assert.equal(signedIn, true)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page.waitForSelector('text=Sign in to save specs')
  assert.equal(signedIn, false)

  await page.fill('input[type="email"]', user.email)
  await page.fill('input[type="password"]', 'correct horse battery staple')
  await page.click('form.cloud-form button[type="submit"]')
  await page.waitForSelector('text=Compile a design spec')
  await page.waitForSelector('text=No saved specs yet')
  assert.ok(await page.locator(`text=${user.email}`).isVisible())

  await page.fill('input[placeholder="Ops dashboard"]', 'Reviewer Console')
  await page.fill('textarea', 'Un agente de IA para revisar código y aprobar cambios')
  await page.click('button:has-text("Compile spec")')
  await page.waitForSelector('text=Unsaved')
  await page.waitForSelector('text=Validation:')
  await page.click('button:has-text("Save to cloud")')
  await page.waitForSelector('text=Saved rev 1')
  await page.waitForSelector('.cloud-spec-list strong:text-is("Reviewer Console")')
  assert.equal(specs.length, 1)

  await page.getByRole('button', { name: 'Load', exact: true }).click()
  await page.waitForSelector('text=Loaded Reviewer Console, revision 1.')
  await page.fill('input[placeholder="Ops dashboard"]', 'Reviewer Console v2')
  await page.click('button:has-text("Save revision")')
  await page.waitForSelector('text=Saved rev 2')
  await page.waitForSelector('text=Saved Reviewer Console v2 as revision 2.')
  assert.equal(specs[0]?.revision, 2)
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await page.waitForSelector('text=Portable export')
  await page.waitForSelector('text=Exported Reviewer Console v2 (revision 2) as 5 portable files.')
  await page.waitForFunction(() => document.activeElement?.id === 'cloud-export-title')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'cloud-export-title', 'export moves focus to the generated panel')
  assert.equal(await page.locator('.cloud-export-files li').count(), 5)
  const installVisible = await page.locator('.cloud-export-row code').textContent()
  assert.match(installVisible ?? '', /^npx shadcn@latest add https:\/\/bali-six-ebon\.vercel\.app\/r\/[a-z0-9-]+\.json/)
  await page.getByRole('button', { name: 'Copy AGENTS.md' }).click()
  await page.waitForSelector('text=AGENTS.md copied to clipboard.')
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^# Reviewer Console v2/)
  await page.getByRole('button', { name: 'Copy agent brief' }).click()
  await page.waitForSelector('text=Agent brief copied to clipboard.')
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^# Reviewer Console v2/)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download AGENTS.md' }).click(),
  ])
  assert.equal(download.suggestedFilename(), 'AGENTS.md')
  const axe = await new AxeBuilder({ page }).analyze()
  assert.deepEqual(axe.violations, [], JSON.stringify(axe.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.length })), null, 2))
  const storageKeys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)])
  assert.equal(storageKeys.some((key) => /token|supabase|cloud-auth/i.test(key)), false, `token-like browser storage keys: ${storageKeys.join(', ')}`)
  if (process.env.TACTO_CLOUD_UI_SHOTS) await page.screenshot({ path: '/tmp/cloud-signed-in.jpg', type: 'jpeg', quality: 82, fullPage: true })

  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.waitForSelector('text=No saved specs yet')
  assert.equal(specs.length, 0)

  await page.setViewportSize({ width: 390, height: 900 })
  await page.waitForTimeout(150)
  assert.ok(await page.locator('text=Compile a design spec').isVisible())
  if (process.env.TACTO_CLOUD_UI_SHOTS) await page.screenshot({ path: '/tmp/cloud-mobile.jpg', type: 'jpeg', quality: 82, fullPage: true })

  await page.getByRole('button', { name: 'Delete account', exact: true }).click()
  await page.fill('.cloud-delete-confirm input[type="password"]', 'correct horse battery staple')
  await page.click('button:has-text("Permanently delete")')
  await page.waitForSelector('text=Sign in to save specs')
  assert.equal(await page.evaluate(() => document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'email'), true)
  assert.equal(deleted, true)
  assert.deepEqual(externalRequests, [], externalRequests.join('\n'))
  assert.deepEqual(consoleErrors, [], consoleErrors.join('\n'))
  assert.deepEqual(pageErrors, [], pageErrors.join('\n'))
  console.log('cloud browser flow: ok')
} finally {
  await browser.close()
  if (server) {
    server.kill()
    await serverDone
  }
}
