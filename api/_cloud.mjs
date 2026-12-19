import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compileSpecToFiles, validateSpec } from '../scripts/compiler-runtime.mjs'
import { entitlementsForPlan } from '../scripts/billing-provider-runtime.mjs'
import { DEFAULT_ORIGIN } from '../scripts/dna-runtime.mjs'

export const CLOUD_ACCESS_COOKIE = '__Host-tacto-cloud-access'
export const CLOUD_REFRESH_COOKIE = '__Host-tacto-cloud-refresh'
export const CLOUD_PKCE_COOKIE = '__Host-tacto-cloud-pkce'
const LOCAL_ACCESS_COOKIE = 'tacto-cloud-access'
const LOCAL_REFRESH_COOKIE = 'tacto-cloud-refresh'
const LOCAL_PKCE_COOKIE = 'tacto-cloud-pkce'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

let catalogData
const catalog = () => (catalogData ??= JSON.parse(readFileSync(fileURLToPath(new URL('../public/r/catalog.json', import.meta.url)), 'utf8')))
const slugs = () => new Set(catalog().items.map((item) => item.slug))

export class CloudError extends Error {
  constructor(status, message, { code, cookies = [] } = {}) {
    super(message)
    this.status = status
    this.code = code
    this.cookies = cookies
  }
}
const bad = (message) => { throw new CloudError(400, message) }
const upstream = () => { throw new CloudError(502, 'Tacto Cloud upstream is unavailable or misconfigured.') }

const first = (...values) => values.find((v) => typeof v === 'string' && v.trim())?.trim() ?? ''
const loopback = (hostname) => hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname.endsWith('.localhost')
const parseUrl = (value, { allowLoopback = true } = {}) => {
  if (!value || typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.pathname !== '/' || url.search || url.hash) return null
    if (url.protocol === 'https:') return url.origin
    if (allowLoopback && url.protocol === 'http:' && loopback(url.hostname)) return url.origin
    return null
  } catch { return null }
}

export function cloudConfig(env = process.env) {
  const enabled = env.TACTO_CLOUD_ENABLED === 'true'
  const url = parseUrl(env.SUPABASE_URL)
  const publishableKey = first(env.SUPABASE_PUBLISHABLE_KEY, env.SUPABASE_ANON_KEY)
  const secretKey = first(env.SUPABASE_SECRET_KEY, env.SUPABASE_SERVICE_ROLE_KEY)
  const appOrigin = parseUrl(env.TACTO_ORIGIN)
  const rawCap = (env.TACTO_CLOUD_GLOBAL_SPEND_CAP_USD ?? '').trim()
  const parsedCap = Number(rawCap)
  // Unset means the documented $100 default; malformed or negative overrides fail closed to $0
  // instead of silently granting a $100 allowance to a misconfigured deployment.
  const globalSpendingCapUsd = rawCap === '' ? 100 : Number.isFinite(parsedCap) && parsedCap >= 0 ? parsedCap : 0
  return {
    enabled,
    configured: Boolean(enabled && url && publishableKey && secretKey && appOrigin),
    url,
    publishableKey,
    secretKey,
    appOrigin: appOrigin ?? DEFAULT_ORIGIN,
    globalSpendingCapUsd,
  }
}

export function parseCookies(req) {
  const out = {}
  for (const part of String(req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=')
    if (i <= 0) continue
    const key = part.slice(0, i).trim()
    try { out[key] = decodeURIComponent(part.slice(i + 1).trim()) } catch { out[key] = part.slice(i + 1).trim() }
  }
  return out
}
const cookieValue = (cookies, host, local, allowLocal = true) => cookies[host] ?? (allowLocal ? cookies[local] : undefined)
const secureRequest = (req) => {
  const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim()
  if (proto) return proto === 'https'
  const host = String(req.headers.host ?? '').split(':')[0].replace(/^\[|\]$/g, '')
  return !loopback(host)
}
const cookieNames = (secure) => secure
  ? { access: CLOUD_ACCESS_COOKIE, refresh: CLOUD_REFRESH_COOKIE, pkce: CLOUD_PKCE_COOKIE }
  : { access: LOCAL_ACCESS_COOKIE, refresh: LOCAL_REFRESH_COOKIE, pkce: LOCAL_PKCE_COOKIE }
const serializeCookie = (name, value, { maxAge, secure }) => {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.max(0, Math.floor(maxAge))}`]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}
export function clearCloudCookies() {
  const pairs = [
    [cookieNames(true), true],
    [cookieNames(false), false],
  ]
  return pairs.flatMap(([names, secure]) => [names.access, names.refresh, names.pkce].map((name) => serializeCookie(name, '', { maxAge: 0, secure })))
}
const clearPkceCookies = () => [
  serializeCookie(cookieNames(true).pkce, '', { maxAge: 0, secure: true }),
  serializeCookie(cookieNames(false).pkce, '', { maxAge: 0, secure: false }),
]
const sessionCookies = (session, secure) => {
  const names = cookieNames(secure)
  const accessAge = Math.max(60, Math.min(7200, Number(session.expiresIn) || 3600) - 30)
  return [
    serializeCookie(names.access, session.accessToken, { maxAge: accessAge, secure }),
    serializeCookie(names.refresh, session.refreshToken, { maxAge: 30 * 24 * 3600, secure }),
  ]
}
const pkceCookie = (verifier, secure) => serializeCookie(cookieNames(secure).pkce, verifier, { maxAge: 600, secure })

const timeout = () => (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(8000) : undefined)
async function cloudFetch(config, path, { key, token, method = 'GET', body, headers = {}, fetchImpl = fetch } = {}) {
  const init = { method, headers: { apikey: key, Authorization: `Bearer ${token ?? key}`, Accept: 'application/json', ...headers }, signal: timeout() }
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  let res
  try { res = await fetchImpl(`${config.url}${path}`, init) } catch { upstream() }
  let text
  try { text = await res.text() } catch { upstream() }
  let data = null
  if (text) {
    try { data = JSON.parse(text) } catch { data = null }
  }
  return { status: res.status, data, headers: res.headers }
}
const authFetch = (config, path, options = {}) => cloudFetch(config, `/auth/v1${path}`, { key: config.publishableKey, ...options })
const userRest = (config, accessToken, path, options = {}) => cloudFetch(config, `/rest/v1${path}`, { key: config.publishableKey, token: accessToken, ...options })
const serviceRest = (config, path, options = {}) => cloudFetch(config, `/rest/v1${path}`, { key: config.secretKey, token: config.secretKey, ...options })

const publicUser = (value) => {
  const user = value && typeof value === 'object' ? value : null
  if (!user || typeof user.id !== 'string' || !UUID.test(user.id)) return null
  return { id: user.id, email: typeof user.email === 'string' ? user.email : '' }
}
const normalizeSession = (payload) => {
  const source = payload && typeof payload === 'object' ? (payload.session && typeof payload.session === 'object' ? payload.session : payload) : null
  if (!source || typeof source.access_token !== 'string' || typeof source.refresh_token !== 'string') return null
  const user = publicUser(payload.user ?? source.user)
  if (!user) return null
  return { accessToken: source.access_token, refreshToken: source.refresh_token, expiresIn: Number(source.expires_in) || 3600, user }
}
const requireEnabled = (config) => {
  if (!config.enabled) throw new CloudError(503, 'Tacto Cloud is disabled in this deployment.', { code: 'cloud-disabled' })
  if (!config.configured) throw new CloudError(503, 'Tacto Cloud is not configured in this deployment.', { code: 'cloud-unconfigured' })
}
const validEmail = (email) => typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const validPassword = (password) => typeof password === 'string' && password.length >= 8 && password.length <= 128 && !password.includes('\0')
const validUuid = (id) => typeof id === 'string' && UUID.test(id)

async function getUser(config, accessToken, fetchImpl) {
  const res = await authFetch(config, '/user', { token: accessToken, fetchImpl })
  if (res.status === 200) return { user: publicUser(res.data), status: res.status }
  return { user: null, status: res.status }
}
async function refreshSession(config, refreshToken, fetchImpl) {
  const res = await authFetch(config, '/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: refreshToken }, fetchImpl })
  if (res.status < 400) return normalizeSession(res.data)
  if (res.status >= 500) upstream()
  if (res.status === 429) throw new CloudError(429, 'Too many session refreshes. Wait a moment and try again.', { code: 'auth-rate-limited' })
  return null
}
async function requireSession(config, req, fetchImpl) {
  const cookies = parseCookies(req)
  const secure = secureRequest(req)
  const access = cookieValue(cookies, CLOUD_ACCESS_COOKIE, LOCAL_ACCESS_COOKIE, !secure)
  const refresh = cookieValue(cookies, CLOUD_REFRESH_COOKIE, LOCAL_REFRESH_COOKIE, !secure)
  if (!access && !refresh) throw new CloudError(401, 'Sign in required.', { code: 'auth-required' })
  if (access) {
    const checked = await getUser(config, access, fetchImpl)
    if (checked.user) return { user: checked.user, accessToken: access, cookies: [] }
    if (checked.status === 429) throw new CloudError(429, 'Too many session checks. Wait a moment and try again.', { code: 'auth-rate-limited' })
    if (![400, 401, 403].includes(checked.status)) upstream()
  }
  if (!refresh) throw new CloudError(401, 'Sign in required.', { code: 'auth-required', cookies: clearCloudCookies() })
  const session = await refreshSession(config, refresh, fetchImpl)
  if (!session) throw new CloudError(401, 'Your session expired. Sign in again.', { code: 'session-expired', cookies: clearCloudCookies() })
  return { user: session.user, accessToken: session.accessToken, cookies: sessionCookies(session, secure) }
}
async function accountSummary(config, user, fetchImpl) {
  const res = await serviceRest(config, '/rpc/tacto_account_summary', { method: 'POST', body: { p_user_id: user.id, p_email: user.email }, fetchImpl })
  if (res.status >= 400 || !res.data || typeof res.data !== 'object') upstream()
  return res.data
}
async function sessionSnapshot(config, session, fetchImpl) {
  const [account, list] = await Promise.all([
    accountSummary(config, session.user, fetchImpl),
    listSpecs(config, session, {}, fetchImpl),
  ])
  return { user: session.user, account, specs: list[1].specs }
}
async function finishSession(config, session, req, fetchImpl) {
  const payload = await sessionSnapshot(config, session, fetchImpl)
  return [payload, sessionCookies(session, secureRequest(req))]
}

const upstreamOrRateLimit = (status, clientStatus, clientMessage, options = {}) => {
  if (status >= 500) upstream()
  if (status === 429) throw new CloudError(429, 'Too many authentication attempts. Wait a moment and try again.', { code: 'auth-rate-limited' })
  throw new CloudError(clientStatus, clientMessage, options)
}

const randomVerifier = () => randomBytes(48).toString('base64url')
const challengeFor = (verifier) => createHash('sha256').update(verifier).digest('base64url')

async function signUp(config, body, req, fetchImpl) {
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!validEmail(email)) bad('"email" must be a valid email address.')
  if (!validPassword(body.password)) bad('"password" must be 8 to 128 characters.')
  const verifier = randomVerifier()
  const redirectTo = `${config.appOrigin}/cloud`
  const res = await authFetch(config, `/signup?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: 'POST',
    body: { email, password: body.password, data: {}, code_challenge: challengeFor(verifier), code_challenge_method: 's256' },
    fetchImpl,
  })
  if (res.status >= 400) upstreamOrRateLimit(res.status, 400, 'Could not create the account. Check the details or sign in instead.')
  const session = normalizeSession(res.data)
  if (session) return finishSession(config, session, req, fetchImpl)
  const user = publicUser(res.data?.user ?? res.data)
  return [{ ok: true, confirmationRequired: true, user }, [pkceCookie(verifier, secureRequest(req))]]
}

async function signIn(config, body, req, fetchImpl) {
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!validEmail(email)) bad('"email" must be a valid email address.')
  if (!validPassword(body.password)) bad('"password" must be 8 to 128 characters.')
  const res = await authFetch(config, '/token?grant_type=password', { method: 'POST', body: { email, password: body.password }, fetchImpl })
  if (res.status >= 400) upstreamOrRateLimit(res.status, 401, 'Invalid email or password, or the email still needs confirmation.', { code: 'invalid-credentials' })
  const session = normalizeSession(res.data)
  if (!session) upstream()
  return finishSession(config, session, req, fetchImpl)
}

async function exchangeCode(config, body, req, fetchImpl) {
  if (typeof body.authCode !== 'string' || body.authCode.length < 8 || body.authCode.length > 512 || [...body.authCode].some((char) => char < '!' || char > '~')) bad('"authCode" must be a valid single-use authentication code.')
  const cookiesIn = parseCookies(req)
  const verifier = cookieValue(cookiesIn, CLOUD_PKCE_COOKIE, LOCAL_PKCE_COOKIE, !secureRequest(req))
  if (!verifier) throw new CloudError(400, 'Open the confirmation link in the same browser used to sign up, or sign in with your password.', { code: 'pkce-missing' })
  const res = await authFetch(config, '/token?grant_type=pkce', { method: 'POST', body: { auth_code: body.authCode, code_verifier: verifier }, fetchImpl })
  if (res.status >= 400) upstreamOrRateLimit(res.status, 401, 'That confirmation link expired or was already used. Sign in again.', { code: 'pkce-invalid' })
  const session = normalizeSession(res.data)
  if (!session) upstream()
  const [payload, sessionCookieList] = await finishSession(config, session, req, fetchImpl)
  return [payload, [...sessionCookieList, ...clearPkceCookies()]]
}

async function signOut(config, req, fetchImpl) {
  const cookies = parseCookies(req)
  const secure = secureRequest(req)
  const access = cookieValue(cookies, CLOUD_ACCESS_COOKIE, LOCAL_ACCESS_COOKIE, !secure)
  const refresh = cookieValue(cookies, CLOUD_REFRESH_COOKIE, LOCAL_REFRESH_COOKIE, !secure)
  let token = access
  if (!token && refresh) {
    try { const session = await refreshSession(config, refresh, fetchImpl); token = session?.accessToken } catch { /* best effort */ }
  }
  if (token) {
    try { await authFetch(config, '/logout', { method: 'POST', token, body: {}, fetchImpl }) } catch { /* best effort */ }
  }
  return [{ ok: true }, clearCloudCookies()]
}

async function deleteAccount(config, session, body, fetchImpl) {
  if (!validPassword(body.password)) throw new CloudError(400, 'Confirm your current password to delete the account.', { code: 'password-confirmation-required' })
  const check = await authFetch(config, '/token?grant_type=password', { method: 'POST', body: { email: session.user.email, password: body.password }, fetchImpl })
  if (check.status >= 400) upstreamOrRateLimit(check.status, 401, 'Password confirmation failed.', { code: 'invalid-credentials' })
  const confirmed = normalizeSession(check.data)
  if (!confirmed || confirmed.user.id !== session.user.id) upstream()
  const res = await cloudFetch(config, `/auth/v1/admin/users/${session.user.id}`, {
    key: config.secretKey,
    token: config.secretKey,
    method: 'DELETE',
    body: { should_soft_delete: false },
    fetchImpl,
  })
  if (res.status >= 400) upstream()
  return [200, { ok: true }, clearCloudCookies()]
}

const specName = (value, fallback) => {
  // oxlint-disable-next-line no-control-regex -- sanitizing untrusted caller input is the point
  const name = String(value ?? fallback ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!name || name.length > 80) bad('"name" is required and may be up to 80 characters.')
  return name
}
const specPrompt = (value, fallback) => {
  // oxlint-disable-next-line no-control-regex
  const prompt = String(value ?? fallback ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  if (prompt.length > 600) bad('"prompt" may be up to 600 characters.')
  return prompt
}
const validSpec = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) bad('"spec" must be a TactoSpec object.')
  const spec = structuredClone(value)
  if (Buffer.byteLength(JSON.stringify(spec), 'utf8') > 24 * 1024) bad('"spec" may be up to 24 KB when serialized.')
  let validation
  try { validation = validateSpec(spec, slugs()) } catch { bad('"spec" does not have the required TactoSpec v1 shape.') }
  return { spec, validation }
}
const specSummarySelect = 'id,name,prompt,revision,created_at,updated_at'
const specFullSelect = 'id,user_id,name,prompt,spec,revision,created_at,updated_at'
const rowOrNotFound = (rows) => Array.isArray(rows) && rows.length ? rows[0] : null

async function saveSpec(config, session, body, fetchImpl) {
  const { spec, validation } = validSpec(body.spec)
  if (!validation.valid) return [422, { error: 'Spec validation failed.', validation }]
  const name = specName(body.name, spec.name)
  const prompt = specPrompt(body.prompt, spec.prompt)
  if (body.specId !== undefined) {
    if (!validUuid(body.specId)) bad('"specId" must be a UUID.')
    if (!Number.isInteger(body.expectedRevision) || body.expectedRevision < 1 || body.expectedRevision > 1000000) bad('"expectedRevision" must be an integer between 1 and 1,000,000 when updating a spec.')
    const next = { ...spec, revision: body.expectedRevision + 1 }
    const q = `id=eq.${encodeURIComponent(body.specId)}&user_id=eq.${session.user.id}&revision=eq.${body.expectedRevision}`
    const res = await userRest(config, session.accessToken, `/tacto_specs?${q}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: { name, prompt, spec: next, revision: next.revision },
      fetchImpl,
    })
    if (res.status >= 400) upstream()
    const row = rowOrNotFound(res.data)
    if (!row) throw new CloudError(409, 'That spec changed since you loaded it. Reload and save again.', { code: 'spec-conflict' })
    return [200, { ok: true, spec: row, validation }]
  }
  if (!Number.isInteger(spec.revision) || spec.revision < 1 || spec.revision > 1000000) bad('"spec.revision" must be an integer between 1 and 1,000,000.')
  const revision = spec.revision
  const countQuery = `select=id&user_id=eq.${session.user.id}&limit=50`
  const countRes = await userRest(config, session.accessToken, `/tacto_specs?${countQuery}`, { fetchImpl })
  if (countRes.status >= 400 || !Array.isArray(countRes.data)) upstream()
  if (countRes.data.length >= 50) throw new CloudError(422, 'Spec storage limit reached (50 saved specs per account). Delete old specs before saving more.', { code: 'spec-limit-reached' })
  const res = await userRest(config, session.accessToken, '/tacto_specs', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: { user_id: session.user.id, name, prompt, spec: { ...spec, revision }, revision },
    fetchImpl,
  })
  if (res.status >= 400) upstream()
  const row = rowOrNotFound(res.data)
  if (!row) upstream()
  return [201, { ok: true, spec: row, validation }]
}

async function listSpecs(config, session, body, fetchImpl) {
  const limit = body.limit === undefined ? 50 : body.limit
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) bad('"limit" must be an integer between 1 and 50.')
  const q = `select=${specSummarySelect}&user_id=eq.${session.user.id}&order=updated_at.desc&limit=${limit}`
  const res = await userRest(config, session.accessToken, `/tacto_specs?${q}`, { fetchImpl })
  if (res.status >= 400 || !Array.isArray(res.data)) upstream()
  return [200, { specs: res.data }]
}
async function getSpec(config, session, body, fetchImpl) {
  if (!validUuid(body.specId)) bad('"specId" must be a UUID.')
  const q = `select=${specFullSelect}&id=eq.${encodeURIComponent(body.specId)}&user_id=eq.${session.user.id}&limit=1`
  const res = await userRest(config, session.accessToken, `/tacto_specs?${q}`, { fetchImpl })
  if (res.status >= 400) upstream()
  const row = rowOrNotFound(res.data)
  if (!row) throw new CloudError(404, 'Spec not found.', { code: 'spec-not-found' })
  return [200, { spec: row }]
}
async function deleteSpec(config, session, body, fetchImpl) {
  if (!validUuid(body.specId)) bad('"specId" must be a UUID.')
  const q = `id=eq.${encodeURIComponent(body.specId)}&user_id=eq.${session.user.id}`
  const res = await userRest(config, session.accessToken, `/tacto_specs?${q}`, { method: 'DELETE', headers: { Prefer: 'return=representation' }, fetchImpl })
  if (res.status >= 400) upstream()
  if (!rowOrNotFound(res.data)) throw new CloudError(404, 'Spec not found.', { code: 'spec-not-found' })
  return [200, { ok: true }]
}

const visibleBlockSlugs = (spec) => {
  const page = Array.isArray(spec.pages) ? spec.pages[0] : null
  const sections = Array.isArray(page?.sections) ? page.sections.filter((section) => section && section.visible) : []
  const blocks = sections.flatMap((section) => Array.isArray(section.blocks) ? section.blocks : [])
  return [...new Set(blocks)].filter((slug) => typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug))
}
const installCommand = (spec, origin) => {
  const blockSlugs = visibleBlockSlugs(spec)
  return `npx shadcn@latest add ${blockSlugs.map((slug) => `${origin}/r/${slug}.json`).join(' ')}`
}
async function exportSpec(config, session, body, fetchImpl) {
  const [, { spec: row }] = await getSpec(config, session, body, fetchImpl)
  const items = catalog().items
  let validation
  try { validation = validateSpec(row.spec, new Set(items.map((item) => item.slug))) } catch {
    throw new CloudError(422, 'Saved spec does not match the expected TactoSpec v1 schema.', { code: 'spec-uncompilable' })
  }
  if (!validation.valid) return [422, { error: 'Saved spec no longer validates against the current catalog.', validation }]
  const blockMeta = Object.fromEntries(items.map((item) => [item.slug, item]))
  for (const slug of visibleBlockSlugs(row.spec)) {
    const item = blockMeta[slug]
    if (!item?.file || (item.origin !== 'Tacto' && (item.dir !== slug || !item.exportName))) throw new CloudError(422, `Saved spec references a block without export metadata: "${slug}".`, { code: 'spec-uncompilable' })
  }
  let files
  try { files = compileSpecToFiles(row.spec, { origin: config.appOrigin, blockMeta }) } catch { throw new CloudError(422, 'Saved spec could not be compiled.', { code: 'spec-uncompilable' }) }
  return [200, { specId: row.id, name: row.name, revision: row.revision, install: installCommand(row.spec, config.appOrigin), files, validation }]
}

const normalizedCost = (value) => {
  if (!Number.isFinite(value) || value < 0) return null
  const normalized = Number(value.toFixed(6))
  if (value > 0 && normalized === 0) return null
  return normalized
}
export async function chargeCredits(config, request, fetchImpl = fetch) {
  const cost = normalizedCost(request.actualProviderCostUsd)
  if (!validUuid(request.userId) || cost === null) return { ok: false, reason: 'invalid-request' }
  const res = await serviceRest(config, '/rpc/tacto_charge_credits', {
    method: 'POST',
    body: {
      p_user_id: request.userId,
      p_idempotency_key: request.idempotencyKey,
      p_credits: request.credits,
      p_actual_provider_cost_usd: cost,
      p_model_id: request.modelId,
      p_global_spending_cap_usd: config.globalSpendingCapUsd,
    },
    fetchImpl,
  })
  if (res.status >= 400 || !res.data || typeof res.data !== 'object') upstream()
  return res.data
}
export async function refundCredits(config, idempotencyKey, fetchImpl = fetch) {
  const res = await serviceRest(config, '/rpc/tacto_refund_credits', { method: 'POST', body: { p_idempotency_key: idempotencyKey }, fetchImpl })
  if (res.status >= 400 || !res.data || typeof res.data !== 'object') upstream()
  return res.data
}

export async function runCloudAction(body, { req, env = process.env, fetchImpl = fetch } = {}) {
  const config = cloudConfig(env)
  if (body.action === 'status') return [200, { enabled: config.enabled, configured: config.configured, authentication: 'optional', transport: 'same-origin' }]
  requireEnabled(config)
  const withSession = async (fn) => {
    const session = await requireSession(config, req, fetchImpl)
    try {
      const [status, payload] = await fn(session)
      return [status, payload, session.cookies]
    } catch (error) {
      if (error instanceof CloudError && session.cookies.length) error.cookies = [...session.cookies, ...(error.cookies ?? [])]
      throw error
    }
  }
  switch (body.action) {
    case 'sign-up': {
      const [payload, cookies] = await signUp(config, body, req, fetchImpl)
      return [payload.confirmationRequired ? 200 : 201, payload, cookies]
    }
    case 'sign-in': {
      const [payload, cookies] = await signIn(config, body, req, fetchImpl)
      return [200, payload, cookies]
    }
    case 'exchange-code': {
      const [payload, cookies] = await exchangeCode(config, body, req, fetchImpl)
      return [200, payload, cookies]
    }
    case 'sign-out': {
      const [payload, cookies] = await signOut(config, req, fetchImpl)
      return [200, payload, cookies]
    }
    case 'delete-account': {
      const session = await requireSession(config, req, fetchImpl)
      try {
        return await deleteAccount(config, session, body, fetchImpl)
      } catch (error) {
        if (error instanceof CloudError && session.cookies.length) error.cookies = [...session.cookies, ...(error.cookies ?? [])]
        throw error
      }
    }
    case 'session':
      return withSession(async (session) => [200, await sessionSnapshot(config, session, fetchImpl)])
    case 'account-summary':
      return withSession(async (session) => [200, { account: await accountSummary(config, session.user, fetchImpl) }])
    case 'billing-status':
      return withSession(async (session) => {
        const account = await accountSummary(config, session.user, fetchImpl)
        return [200, { planId: account.planId, subscription: account.subscription, entitlements: entitlementsForPlan(account.planId), credits: { monthly: account.monthlyCredits, dailyCap: account.dailyCreditCap, remaining: account.creditsRemaining, spent: account.creditsSpent } }]
      })
    case 'save-spec':
      return withSession(async (session) => {
        const [status, payload] = await saveSpec(config, session, body, fetchImpl)
        return [status, payload]
      })
    case 'list-specs':
      return withSession(async (session) => listSpecs(config, session, body, fetchImpl))
    case 'get-spec':
      return withSession(async (session) => getSpec(config, session, body, fetchImpl))
    case 'delete-spec':
      return withSession(async (session) => deleteSpec(config, session, body, fetchImpl))
    case 'export-spec':
      return withSession(async (session) => exportSpec(config, session, body, fetchImpl))
    default:
      bad('Unknown action. Use: status, sign-up, sign-in, exchange-code, sign-out, delete-account, session, account-summary, billing-status, save-spec, list-specs, get-spec, export-spec, or delete-spec.')
  }
}
