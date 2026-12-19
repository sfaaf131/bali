import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import cloudHandler from '../api/cloud.mjs'
import { chargeCredits, refundCredits, cloudConfig, runCloudAction } from '../api/_cloud.mjs'
import { compileIntentToSpec } from './compiler-runtime.mjs'

const PASSWORD = 'correct horse battery staple'
const PUBLISHABLE = 'publishable-test-key'
const SECRET = 'secret-test-key'
const sha256url = (value) => createHash('sha256').update(value).digest('base64url')
const token = () => randomBytes(24).toString('base64url')

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}) } catch { reject(new Error('bad json')) }
    })
    req.on('error', reject)
  })
}
const sendJson = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'content-type': 'application/json', ...headers })
  res.end(body === null ? '' : JSON.stringify(body))
}
const projectRows = (rows, select) => {
  if (!select) return rows
  const fields = select.split(',')
  return rows.map((row) => Object.fromEntries(fields.map((field) => [field, row[field]])))
}

function startFakeSupabase() {
  const users = new Map()
  const access = new Map()
  const refresh = new Map()
  const confirmations = new Map()
  const accounts = new Map()
  const receipts = new Map()
  const specs = []
  const userFor = (req) => {
    const bearer = String(req.headers.authorization ?? '').replace(/^Bearer /, '')
    const email = access.get(bearer)
    return email ? users.get(email) : null
  }
  const issue = (user) => {
    const accessToken = token()
    const refreshToken = token()
    access.set(accessToken, user.email)
    refresh.set(refreshToken, user.email)
    return { access_token: accessToken, refresh_token: refreshToken, expires_in: 3600, token_type: 'bearer', user: { id: user.id, email: user.email } }
  }
  const account = (user) => {
    if (!accounts.has(user.id)) accounts.set(user.id, { planId: 'community', monthlyCredits: 25, dailyCreditCap: 5, creditsRemaining: 25 })
    return accounts.get(user.id)
  }
  const summary = (user) => {
    const acct = account(user)
    const mine = [...receipts.values()].filter((r) => r.user_id === user.id && !r.refunded)
    return { userId: user.id, planId: acct.planId, monthlyCredits: acct.monthlyCredits, dailyCreditCap: acct.dailyCreditCap, creditsRemaining: acct.creditsRemaining, creditsSpent: mine.reduce((n, r) => n + r.credits, 0), charges: mine.length, cycleStartedAt: new Date().toISOString(), subscription: { planId: acct.planId, status: 'none', currentPeriodEnd: null } }
  }
  const filters = (url) => {
    const out = {}
    for (const key of ['id', 'user_id', 'revision']) {
      const value = url.searchParams.get(key)
      if (value?.startsWith('eq.')) out[key] = value.slice(3)
    }
    return out
  }
  const match = (row, filter, user) => row.user_id === user.id && (!filter.id || row.id === filter.id) && (!filter.user_id || row.user_id === filter.user_id) && (!filter.revision || String(row.revision) === filter.revision)

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://supabase.test')
    const body = await readBody(req).catch(() => null)
    if (body === null) return sendJson(res, 400, { error: 'bad json' })
    if (url.pathname === '/auth/v1/signup' && req.method === 'POST') {
      if (!body.email || !body.password || !body.code_challenge || body.code_challenge_method !== 's256') return sendJson(res, 400, { error: 'bad signup' })
      if (users.has(body.email)) return sendJson(res, 422, { error: 'user_exists' })
      const user = { id: randomUUID(), email: body.email, password: body.password }
      users.set(user.email, user)
      const code = token()
      confirmations.set(code, { email: user.email, challenge: body.code_challenge })
      return sendJson(res, 200, { user: { id: user.id, email: user.email } })
    }
    if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
      const grant = url.searchParams.get('grant_type')
      if (grant === 'password') {
        const user = users.get(body.email)
        if (!user || user.password !== body.password) return sendJson(res, 400, { error: 'invalid_grant' })
        return sendJson(res, 200, issue(user))
      }
      if (grant === 'refresh_token') {
        const email = refresh.get(body.refresh_token)
        if (!email) return sendJson(res, 400, { error: 'invalid_grant' })
        refresh.delete(body.refresh_token)
        return sendJson(res, 200, issue(users.get(email)))
      }
      if (grant === 'pkce') {
        const pending = confirmations.get(body.auth_code)
        if (!pending || sha256url(body.code_verifier ?? '') !== pending.challenge) return sendJson(res, 400, { error: 'invalid_grant' })
        confirmations.delete(body.auth_code)
        return sendJson(res, 200, issue(users.get(pending.email)))
      }
    }
    if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
      const user = userFor(req)
      if (!user) return sendJson(res, 401, { error: 'invalid token' })
      return sendJson(res, 200, { id: user.id, email: user.email })
    }
    if (url.pathname === '/auth/v1/logout' && req.method === 'POST') {
      const bearer = String(req.headers.authorization ?? '').replace(/^Bearer /, '')
      const email = access.get(bearer)
      if (email) {
        for (const [value, owner] of [...access]) if (owner === email) access.delete(value)
        for (const [value, owner] of [...refresh]) if (owner === email) refresh.delete(value)
      }
      return sendJson(res, 204, null)
    }
    if (url.pathname.startsWith('/auth/v1/admin/users/') && req.method === 'DELETE') {
      if (req.headers.apikey !== SECRET || req.headers.authorization !== `Bearer ${SECRET}`) return sendJson(res, 401, { error: 'admin key required' })
      const id = decodeURIComponent(url.pathname.split('/').pop() ?? '')
      const user = [...users.values()].find((u) => u.id === id)
      if (!user) return sendJson(res, 404, { error: 'user_not_found' })
      users.delete(user.email)
      for (const [value, email] of [...access]) if (email === user.email) access.delete(value)
      for (const [value, email] of [...refresh]) if (email === user.email) refresh.delete(value)
      for (let i = specs.length - 1; i >= 0; i -= 1) if (specs[i].user_id === id) specs.splice(i, 1)
      return sendJson(res, 200, {})
    }
    if (url.pathname === '/rest/v1/rpc/tacto_account_summary' && req.method === 'POST') {
      const user = [...users.values()].find((u) => u.id === body.p_user_id)
      if (!user) return sendJson(res, 404, { error: 'missing user' })
      return sendJson(res, 200, summary(user))
    }
    if (url.pathname === '/rest/v1/rpc/tacto_charge_credits' && req.method === 'POST') {
      const user = [...users.values()].find((u) => u.id === body.p_user_id)
      if (!user) return sendJson(res, 200, { ok: false, reason: 'invalid-request' })
      const existing = receipts.get(body.p_idempotency_key)
      if (existing) {
        const same = existing.user_id === user.id && existing.credits === body.p_credits && existing.actual_provider_cost_usd === body.p_actual_provider_cost_usd && existing.model_id === body.p_model_id
        return sendJson(res, 200, same ? { ok: true, replayed: true, receipt: existing } : { ok: false, reason: 'idempotency-conflict' })
      }
      const acct = account(user)
      if (acct.creditsRemaining < body.p_credits) return sendJson(res, 200, { ok: false, reason: 'insufficient-credits' })
      acct.creditsRemaining -= body.p_credits
      const receipt = { id: randomUUID(), idempotency_key: body.p_idempotency_key, user_id: user.id, credits: body.p_credits, actual_provider_cost_usd: body.p_actual_provider_cost_usd, model_id: body.p_model_id, balance_after: acct.creditsRemaining, refunded: false }
      receipts.set(receipt.idempotency_key, receipt)
      return sendJson(res, 200, { ok: true, replayed: false, receipt })
    }
    if (url.pathname === '/rest/v1/rpc/tacto_refund_credits' && req.method === 'POST') {
      const receipt = receipts.get(body.p_idempotency_key)
      if (!receipt) return sendJson(res, 200, { ok: false, reason: 'unknown-receipt' })
      if (receipt.refunded) return sendJson(res, 200, { ok: true, alreadyRefunded: true, receipt })
      receipt.refunded = true
      const acct = account([...users.values()].find((u) => u.id === receipt.user_id))
      acct.creditsRemaining = Math.min(acct.monthlyCredits, acct.creditsRemaining + receipt.credits)
      receipt.refund_balance_after = acct.creditsRemaining
      return sendJson(res, 200, { ok: true, alreadyRefunded: false, receipt })
    }
    if (url.pathname === '/rest/v1/tacto_specs') {
      const user = userFor(req)
      if (!user) return sendJson(res, 401, { error: 'invalid token' })
      const filter = filters(url)
      if (req.method === 'POST') {
        if (body.user_id !== user.id) return sendJson(res, 403, { error: 'rls' })
        const now = new Date().toISOString()
        const row = { id: randomUUID(), user_id: user.id, name: body.name, prompt: body.prompt, spec: body.spec, revision: body.revision, created_at: now, updated_at: now }
        specs.push(row)
        return sendJson(res, 201, [row])
      }
      const mine = specs.filter((row) => match(row, filter, user)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      if (req.method === 'GET') return sendJson(res, 200, projectRows(mine.slice(0, Number(url.searchParams.get('limit') ?? 50)), url.searchParams.get('select')))
      if (req.method === 'PATCH') {
        const rows = mine
        for (const row of rows) Object.assign(row, { name: body.name, prompt: body.prompt, spec: body.spec, revision: body.revision, updated_at: new Date().toISOString() })
        return sendJson(res, 200, rows)
      }
      if (req.method === 'DELETE') {
        const rows = mine
        for (const row of rows) specs.splice(specs.indexOf(row), 1)
        return sendJson(res, 200, rows)
      }
    }
    return sendJson(res, 404, { error: `not found: ${req.method} ${url.pathname}` })
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    server,
    users,
    access,
    refresh,
    confirmations,
    receipts,
    specs,
    url: `http://127.0.0.1:${server.address().port}`,
  })))
}

let supabase
let cloudServer
let cloudUrl
let savedEnv
let ip = 0

const jarHeaders = (jar) => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ')
const applyCookies = (jar, responseOrWrapper) => {
  const response = responseOrWrapper.headers ? responseOrWrapper : responseOrWrapper.res
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(';')
    const i = pair.indexOf('=')
    const name = pair.slice(0, i)
    const value = pair.slice(i + 1)
    if (/Max-Age=0(?:;|$)/i.test(cookie)) delete jar[name]
    else jar[name] = value
  }
}
const call = async (payload, { jar = {}, ipSuffix, headers = {} } = {}) => {
  const res = await fetch(cloudUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': `203.0.113.${ipSuffix ?? ++ip}`,
      'x-forwarded-proto': 'https',
      ...(Object.keys(jar).length ? { cookie: jarHeaders(jar) } : {}),
      ...headers,
    },
    body: JSON.stringify(payload),
  })
  if (jar && typeof jar === 'object') applyCookies(jar, res)
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* empty or invalid */ }
  return { res, json, text, cookies: res.headers.getSetCookie() }
}

before(async () => {
  savedEnv = { ...process.env }
  supabase = await startFakeSupabase()
  process.env.TACTO_CLOUD_ENABLED = 'true'
  process.env.SUPABASE_URL = supabase.url
  process.env.SUPABASE_PUBLISHABLE_KEY = PUBLISHABLE
  process.env.SUPABASE_SECRET_KEY = SECRET
  process.env.TACTO_ORIGIN = 'https://app.example'
  cloudServer = createServer(cloudHandler)
  await new Promise((resolve) => cloudServer.listen(0, '127.0.0.1', resolve))
  cloudUrl = `http://127.0.0.1:${cloudServer.address().port}/api/cloud`
})
after(async () => {
  for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key]
  Object.assign(process.env, savedEnv)
  await Promise.all([
    new Promise((resolve) => cloudServer.close(resolve)),
    new Promise((resolve) => supabase.server.close(resolve)),
  ])
})

test('cloud status is public, honest, and does not leak keys', async () => {
  const { res, json, text } = await call({ action: 'status' })
  assert.equal(res.status, 200)
  assert.deepEqual(json, { enabled: true, configured: true, authentication: 'optional', transport: 'same-origin' })
  assert.ok(!text.includes(PUBLISHABLE) && !text.includes(SECRET))
  const saved = process.env.TACTO_CLOUD_ENABLED
  delete process.env.TACTO_CLOUD_ENABLED
  try {
    const off = await call({ action: 'status' })
    assert.deepEqual(off.json, { enabled: false, configured: false, authentication: 'optional', transport: 'same-origin' })
    assert.equal((await call({ action: 'sign-in', email: 'a@example.com', password: PASSWORD })).res.status, 503)
  } finally { process.env.TACTO_CLOUD_ENABLED = saved }
  const savedOrigin = process.env.TACTO_ORIGIN
  delete process.env.TACTO_ORIGIN
  try {
    const noOrigin = await call({ action: 'status' })
    assert.equal(noOrigin.json.configured, false)
    assert.equal((await call({ action: 'sign-in', email: 'a@example.com', password: PASSWORD })).res.status, 503)
  } finally { process.env.TACTO_ORIGIN = savedOrigin }
})

test('signup uses PKCE confirmation, exchange sets only HttpOnly session cookies, and spec CRUD enforces revision concurrency', async () => {
  const jar = {}
  const weak = await call({ action: 'sign-up', email: 'one@example.com', password: 'short' }, { jar })
  assert.equal(weak.res.status, 400)

  const signup = await call({ action: 'sign-up', email: 'one@example.com', password: PASSWORD }, { jar })
  assert.equal(signup.res.status, 200)
  assert.equal(signup.json.confirmationRequired, true)
  assert.ok(signup.cookies.some((c) => c.startsWith('__Host-tacto-cloud-pkce=')))
  assert.ok(signup.cookies.every((c) => c.includes('HttpOnly') && c.includes('SameSite=Strict') && c.includes('Secure')))
  assert.ok(!signup.text.includes('access_token') && !signup.text.includes('refresh_token'))
  assert.equal(supabase.confirmations.size, 1)
  const [[authCode]] = supabase.confirmations

  const wrong = await call({ action: 'exchange-code', authCode: 'wrong-code' }, { jar })
  assert.equal(wrong.res.status, 401)
  const exchanged = await call({ action: 'exchange-code', authCode }, { jar })
  assert.equal(exchanged.res.status, 200)
  assert.equal(exchanged.json.user.email, 'one@example.com')
  assert.equal(exchanged.json.account.creditsRemaining, 25)
  assert.ok(exchanged.cookies.some((c) => c.startsWith('__Host-tacto-cloud-access=')))
  assert.ok(exchanged.cookies.some((c) => c.startsWith('__Host-tacto-cloud-refresh=')))
  assert.ok(!exchanged.text.includes('access_token') && !exchanged.text.includes('refresh_token'))
  applyCookies(jar, exchanged)
  assert.ok(jar['__Host-tacto-cloud-access'])
  assert.ok(jar['__Host-tacto-cloud-refresh'])

  const spec = compileIntentToSpec({ prompt: 'Un agente de IA para revisar código', name: 'Reviewer Console' })
  const created = await call({ action: 'save-spec', name: spec.name, spec }, { jar })
  assert.equal(created.res.status, 201)
  assert.equal(created.json.spec.revision, 1)
  assert.equal(created.json.validation.valid, true)
  const specId = created.json.spec.id
  assert.equal(supabase.specs.length, 1)

  const listed = await call({ action: 'list-specs' }, { jar })
  assert.equal(listed.res.status, 200)
  assert.equal(listed.json.specs.length, 1)
  assert.equal(listed.json.specs[0].spec, undefined)

  assert.equal((await call({ action: 'save-spec', specId, spec }, { jar })).res.status, 400)
  assert.equal((await call({ action: 'save-spec', specId, expectedRevision: 99, spec }, { jar })).res.status, 409)
  const updated = await call({ action: 'save-spec', specId, expectedRevision: 1, spec }, { jar })
  assert.equal(updated.res.status, 200)
  assert.equal(updated.json.spec.revision, 2)

  const got = await call({ action: 'get-spec', specId }, { jar })
  assert.equal(got.res.status, 200)
  assert.equal(got.json.spec.spec.revision, 2)
  assert.equal((await call({ action: 'delete-spec', specId }, { jar })).res.status, 200)
  assert.equal((await call({ action: 'get-spec', specId }, { jar })).res.status, 404)

  const out = await call({ action: 'sign-out' }, { jar })
  assert.equal(out.res.status, 200)
  assert.ok(out.cookies.some((c) => c.startsWith('__Host-tacto-cloud-access=') && /Max-Age=0/.test(c)))
})

test('export-spec compiles saved specs to portable files and enforces ownership', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'export@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'export@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const spec = compileIntentToSpec({ prompt: 'Un agente de IA para revisar código y aprobar cambios', name: 'Export Console' })
  const created = await call({ action: 'save-spec', name: spec.name, spec }, { jar })
  assert.equal(created.res.status, 201)
  const specId = created.json.spec.id
  assert.equal((await call({ action: 'export-spec' }, { jar })).res.status, 400)
  assert.equal((await call({ action: 'export-spec', specId: '44444444-4444-4444-8444-444444444444' }, { jar })).res.status, 404)
  const otherJar = {}
  await call({ action: 'sign-up', email: 'export-other@example.com', password: PASSWORD }, { jar: otherJar })
  const otherSigned = await call({ action: 'sign-in', email: 'export-other@example.com', password: PASSWORD }, { jar: otherJar })
  applyCookies(otherJar, otherSigned)
  assert.equal((await call({ action: 'export-spec', specId }, { jar: otherJar })).res.status, 404, 'other users cannot export a spec they do not own')
  const exported = await call({ action: 'export-spec', specId }, { jar })
  assert.equal(exported.res.status, 200)
  assert.equal(exported.json.specId, specId)
  assert.equal(exported.json.name, 'Export Console')
  assert.equal(exported.json.revision, 1)
  assert.deepEqual(Object.keys(exported.json.files), ['src/App.tsx', 'src/tokens.css', 'tacto.spec.json', 'tacto.dna.json', 'AGENTS.md'])
  assert.match(exported.json.install, /^npx shadcn@latest add https:\/\/app\.example\/r\/[a-z0-9-]+\.json/)
  assert.deepEqual(JSON.parse(exported.json.files['tacto.spec.json']), created.json.spec.spec)
  assert.match(exported.json.files['src/App.tsx'], /FeelProvider/)
  assert.ok(exported.json.files['AGENTS.md'].includes(exported.json.install))
  assert.equal(JSON.parse(exported.json.files['tacto.dna.json']).$schema, 'https://www.designtokens.org/tr/2025.10/format/')
  assert.ok(!exported.text.includes('access_token') && !exported.text.includes('refresh_token'))
  assert.equal((await call({ action: 'export-spec', specId }, { jar: {}, ipSuffix: 210 })).res.status, 401)
  assert.equal((await call({ action: 'delete-spec', specId }, { jar })).res.status, 200)
  assert.equal((await call({ action: 'export-spec', specId }, { jar })).res.status, 404)
})

test('sign-out revokes the upstream session when only the refresh cookie survives', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'signout@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'signout@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const access = jar['__Host-tacto-cloud-access']
  const refresh = jar['__Host-tacto-cloud-refresh']
  supabase.access.delete(access)
  delete jar['__Host-tacto-cloud-access']
  const out = await call({ action: 'sign-out' }, { jar })
  assert.equal(out.res.status, 200)
  assert.ok(out.cookies.some((c) => c.startsWith('__Host-tacto-cloud-access=') && /Max-Age=0/.test(c)))
  assert.equal(supabase.refresh.has(refresh), false, 'sign-out must revoke the refresh token upstream')
  assert.equal([...supabase.refresh.values()].includes('signout@example.com'), false)
})

test('password sign-in works and expired access is transparently refreshed with rotation', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'two@example.com', password: PASSWORD }, { jar })
  const bad = await call({ action: 'sign-in', email: 'two@example.com', password: 'wrong-password' }, { jar })
  assert.equal(bad.res.status, 401)
  assert.match(bad.json.error, /Invalid email or password/)
  const signed = await call({ action: 'sign-in', email: 'two@example.com', password: PASSWORD }, { jar })
  assert.equal(signed.res.status, 200)
  applyCookies(jar, signed)
  const originalAccess = jar['__Host-tacto-cloud-access']
  const originalRefresh = jar['__Host-tacto-cloud-refresh']
  supabase.access.delete(originalAccess)

  const session = await call({ action: 'session' }, { jar })
  assert.equal(session.res.status, 200)
  applyCookies(jar, session)
  assert.notEqual(jar['__Host-tacto-cloud-access'], originalAccess)
  assert.notEqual(jar['__Host-tacto-cloud-refresh'], originalRefresh)
  assert.equal(session.json.user.email, 'two@example.com')
  assert.ok(Array.isArray(session.json.specs))
  assert.equal('providerCostUsd' in session.json.account, false)
  assert.ok(!session.text.includes('access_token') && !session.text.includes('refresh_token'))

  const billing = await call({ action: 'billing-status' }, { jar })
  assert.equal(billing.res.status, 200)
  assert.equal(billing.json.planId, 'community')
  assert.equal(billing.json.subscription.status, 'none')
  assert.equal(billing.json.entitlements.monthlyCredits, 25)
  assert.deepEqual(billing.json.entitlements.cloudFeatures, [])
})

test('invalid or hostile specs fail closed before touching storage and unauthenticated users cannot read', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'three@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'three@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const spec = compileIntentToSpec({ prompt: 'Dashboard fintech' })
  spec.pages[0].sections[0].blocks = ['unknown-block']
  const before = supabase.specs.length
  const invalid = await call({ action: 'save-spec', spec }, { jar })
  assert.equal(invalid.res.status, 422)
  assert.ok(invalid.json.validation.issues.some((issue) => issue.code === 'UNKNOWN_BLOCK'))
  assert.equal(supabase.specs.length, before)
  const typographyLess = compileIntentToSpec({ prompt: 'Dashboard fintech' })
  delete typographyLess.dna.typography
  const uncompilable = await call({ action: 'save-spec', spec: typographyLess }, { jar })
  assert.equal(uncompilable.res.status, 422, 'specs the compiler cannot emit must fail validation before storage')
  assert.ok(uncompilable.json.validation.issues.some((issue) => issue.code === 'DNA_TYPOGRAPHY'))
  assert.equal(supabase.specs.length, before)
  const oversized = await call({ action: 'save-spec', spec: { ...spec, pages: [{ ...spec.pages[0], sections: [{ ...spec.pages[0].sections[0], blocks: ['prompt-box'] }] }], extra: 'x'.repeat(25 * 1024) } }, { jar })
  assert.equal(oversized.res.status, 400)
  assert.match(oversized.json.error, /24 KB/)
  const valid = compileIntentToSpec({ prompt: 'Dashboard fintech' })
  const now = new Date().toISOString()
  const ownerId = signed.json.user.id
  for (let i = 0; i < 50; i += 1) supabase.specs.push({ id: crypto.randomUUID(), user_id: ownerId, name: `quota-${i}`, prompt: '', spec: valid, revision: 1, created_at: now, updated_at: now })
  const limited = await call({ action: 'save-spec', spec: valid }, { jar })
  assert.equal(limited.res.status, 422)
  assert.equal(limited.json.code, 'spec-limit-reached')
  for (let i = supabase.specs.length - 1; i >= 0; i -= 1) if (supabase.specs[i].name.startsWith('quota-')) supabase.specs.splice(i, 1)
  assert.equal((await call({ action: 'list-specs' }, { jar: {}, ipSuffix: 200 })).res.status, 401)
})

test('cloudConfig fails closed on malformed global spend caps', () => {
  assert.equal(cloudConfig({}).globalSpendingCapUsd, 100)
  assert.equal(cloudConfig({ TACTO_CLOUD_GLOBAL_SPEND_CAP_USD: '' }).globalSpendingCapUsd, 100)
  assert.equal(cloudConfig({ TACTO_CLOUD_GLOBAL_SPEND_CAP_USD: '0' }).globalSpendingCapUsd, 0)
  assert.equal(cloudConfig({ TACTO_CLOUD_GLOBAL_SPEND_CAP_USD: '12.5' }).globalSpendingCapUsd, 12.5)
  for (const value of ['-1', '5 USD', '1,000', 'abc', 'Infinity', 'NaN']) {
    assert.equal(cloudConfig({ TACTO_CLOUD_GLOBAL_SPEND_CAP_USD: value }).globalSpendingCapUsd, 0, `${value} must fail closed`)
  }
})

test('delete-account is authenticated, uses only the server admin boundary, clears cookies, and removes owned cloud data', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'delete@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'delete@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const spec = compileIntentToSpec({ prompt: 'Dashboard fintech' })
  const created = await call({ action: 'save-spec', spec }, { jar })
  assert.equal(created.res.status, 201)
  assert.equal((await call({ action: 'delete-account', password: PASSWORD }, { jar: {}, ipSuffix: 230 })).res.status, 401)
  assert.equal((await call({ action: 'delete-account' }, { jar })).res.status, 400)
  assert.equal((await call({ action: 'delete-account', password: 'wrong-password' }, { jar })).res.status, 401)
  assert.equal(supabase.specs.length, 1)
  const deleted = await call({ action: 'delete-account', password: PASSWORD }, { jar })
  assert.equal(deleted.res.status, 200)
  assert.ok(deleted.cookies.some((c) => c.startsWith('__Host-tacto-cloud-access=') && /Max-Age=0/.test(c)))
  assert.equal(supabase.specs.length, 0)
  assert.equal((await call({ action: 'sign-in', email: 'delete@example.com', password: PASSWORD }, { jar: {}, ipSuffix: 231 })).res.status, 401)
})

test('delete-account keeps a rotated session when password confirmation fails', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'delete-refresh@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'delete-refresh@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const oldAccess = jar['__Host-tacto-cloud-access']
  const oldRefresh = jar['__Host-tacto-cloud-refresh']
  supabase.access.delete(oldAccess)
  const wrong = await call({ action: 'delete-account', password: 'wrong-password' }, { jar })
  assert.equal(wrong.res.status, 401)
  assert.notEqual(jar['__Host-tacto-cloud-access'], oldAccess)
  assert.notEqual(jar['__Host-tacto-cloud-refresh'], oldRefresh)
  const session = await call({ action: 'session' }, { jar })
  assert.equal(session.res.status, 200)
  assert.equal(session.json.user.email, 'delete-refresh@example.com')
})

test('rotated session cookies survive a failing action after refresh', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'refresh-fail@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'refresh-fail@example.com', password: PASSWORD }, { jar })
  applyCookies(jar, signed)
  const oldAccess = jar['__Host-tacto-cloud-access']
  const oldRefresh = jar['__Host-tacto-cloud-refresh']
  supabase.access.delete(oldAccess)
  const missing = await call({ action: 'get-spec', specId: '44444444-4444-4444-8444-444444444444' }, { jar })
  assert.equal(missing.res.status, 404)
  assert.notEqual(jar['__Host-tacto-cloud-access'], oldAccess)
  assert.notEqual(jar['__Host-tacto-cloud-refresh'], oldRefresh)
  const session = await call({ action: 'session' }, { jar })
  assert.equal(session.res.status, 200)
  assert.equal(session.json.user.email, 'refresh-fail@example.com')
})

test('server-side credit ledger helpers preserve idempotency and expose failure reasons', async () => {
  const jar = {}
  await call({ action: 'sign-up', email: 'four@example.com', password: PASSWORD }, { jar })
  const signed = await call({ action: 'sign-in', email: 'four@example.com', password: PASSWORD }, { jar })
  const userId = signed.json.user.id
  const config = cloudConfig()
  const request = { userId, idempotencyKey: 'ledger-test-key-1', credits: 2, actualProviderCostUsd: 0.01, modelId: 'gemini-2.5-flash-lite' }
  const first = await chargeCredits(config, request)
  assert.equal(first.ok, true)
  assert.equal(first.replayed, false)
  const replay = await chargeCredits(config, request)
  assert.equal(replay.ok, true)
  assert.equal(replay.replayed, true)
  const conflict = await chargeCredits(config, { ...request, credits: 3 })
  assert.equal(conflict.ok, false)
  assert.equal(conflict.reason, 'idempotency-conflict')
  const tooMuch = await chargeCredits(config, { ...request, idempotencyKey: 'ledger-test-key-2', credits: 99 })
  assert.equal(tooMuch.ok, false)
  assert.equal(tooMuch.reason, 'insufficient-credits')
  const precise = await chargeCredits(config, { ...request, idempotencyKey: 'ledger-test-key-precision', credits: 1, actualProviderCostUsd: 0.0100004 })
  assert.equal(precise.ok, true)
  assert.equal(precise.receipt.actual_provider_cost_usd, 0.01)
  const preciseReplay = await chargeCredits(config, { ...request, idempotencyKey: 'ledger-test-key-precision', credits: 1, actualProviderCostUsd: 0.0100004 })
  assert.equal(preciseReplay.replayed, true)
  const tooTiny = await chargeCredits(config, { ...request, idempotencyKey: 'ledger-test-key-tiny', actualProviderCostUsd: 0.0000004 })
  assert.equal(tooTiny.ok, false)
  assert.equal(tooTiny.reason, 'invalid-request')
  const refund = await refundCredits(config, request.idempotencyKey)
  assert.equal(refund.ok, true)
  assert.equal(refund.alreadyRefunded, false)
  assert.equal(refund.receipt.balance_after, 23)
  assert.equal(refund.receipt.refund_balance_after, 24)
  const again = await refundCredits(config, request.idempotencyKey)
  assert.equal(again.alreadyRefunded, true)
})

test('upstream auth failures are not misreported as bad credentials', async () => {
  const env = { TACTO_CLOUD_ENABLED: 'true', SUPABASE_URL: 'https://supabase.example', SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE, SUPABASE_SECRET_KEY: SECRET, TACTO_ORIGIN: 'https://app.example' }
  const req = { headers: { host: 'app.example', 'x-forwarded-proto': 'https' } }
  const failingFetch = async () => new Response('{}', { status: 500, headers: { 'content-type': 'application/json' } })
  await assert.rejects(runCloudAction({ action: 'sign-in', email: 'one@example.com', password: PASSWORD }, { req, env, fetchImpl: failingFetch }), (error) => error.status === 502)
  const limitedFetch = async () => new Response('{}', { status: 429, headers: { 'content-type': 'application/json' } })
  await assert.rejects(runCloudAction({ action: 'sign-in', email: 'one@example.com', password: PASSWORD }, { req, env, fetchImpl: limitedFetch }), (error) => error.status === 429 && error.code === 'auth-rate-limited')
  const refreshLimitedFetch = async (url) => new Response('{}', { status: String(url).includes('grant_type=refresh_token') ? 429 : 401, headers: { 'content-type': 'application/json' } })
  const expiredReq = { headers: { ...req.headers, cookie: '__Host-tacto-cloud-access=expired; __Host-tacto-cloud-refresh=refresh' } }
  await assert.rejects(runCloudAction({ action: 'session' }, { req: expiredReq, env, fetchImpl: refreshLimitedFetch }), (error) => error.status === 429 && error.code === 'auth-rate-limited')
  const inactiveNamesReq = { headers: { ...req.headers, cookie: 'tacto-cloud-access=access; tacto-cloud-refresh=refresh' } }
  await assert.rejects(runCloudAction({ action: 'session' }, { req: inactiveNamesReq, env, fetchImpl: failingFetch }), (error) => error.status === 401 && error.code === 'auth-required')
  const activeReq = { headers: { ...req.headers, cookie: '__Host-tacto-cloud-access=access' } }
  const userLimitedFetch = async (url) => new Response('{}', { status: String(url).includes('/auth/v1/user') ? 429 : 401, headers: { 'content-type': 'application/json' } })
  await assert.rejects(runCloudAction({ action: 'session' }, { req: activeReq, env, fetchImpl: userLimitedFetch }), (error) => error.status === 429 && error.code === 'auth-rate-limited')
  const brokenBodyFetch = async () => ({ status: 200, headers: new Headers(), text: async () => { throw new Error('connection reset') } })
  await assert.rejects(runCloudAction({ action: 'sign-in', email: 'one@example.com', password: PASSWORD }, { req, env, fetchImpl: brokenBodyFetch }), (error) => error.status === 502)
})

test('cloud endpoint inherits the hardened transport guard', async () => {
  assert.equal((await fetch(cloudUrl)).status, 405)
  assert.equal((await fetch(cloudUrl, { method: 'OPTIONS' })).status, 204)
  const evil = await call({ action: 'status' }, { headers: { origin: 'https://evil.example' }, ipSuffix: 220 })
  assert.equal(evil.res.status, 403)
  const plain = await fetch(cloudUrl, { method: 'POST', headers: { 'content-type': 'text/plain', 'x-forwarded-for': '203.0.113.221' }, body: '{}' })
  assert.equal(plain.status, 415)
})
