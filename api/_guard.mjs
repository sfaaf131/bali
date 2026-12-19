// Shared transport guards for Tacto API endpoints: origin, method, rate limit, body size, and payload safety.
import { resolveSiteOrigin } from '../scripts/dna-runtime.mjs'
export const MAX_BODY = 32768
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SECURE_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" }

// Iterative JSON check: prototype-pollution keys, nesting depth, and node flood.
// The HTTP body cap (32 KB) already bounds work; this limit leaves room for valid
// TactoSpec payloads (up to 24 KB) while still rejecting pathological node counts.
export function inspectPayload(value, { maxDepth = 16, maxNodes = 8000 } = {}) {
  const stack = [[value, 1]]
  let nodes = 0
  while (stack.length) {
    const [node, depth] = stack.pop()
    if (node === null || typeof node !== 'object') continue
    if (depth > maxDepth) return { ok: false, reason: 'depth' }
    const children = Array.isArray(node) ? node : Object.keys(node)
    if (!Array.isArray(node) && children.some((key) => FORBIDDEN_KEYS.has(key))) return { ok: false, reason: 'keys' }
    nodes += children.length
    if (nodes > maxNodes) return { ok: false, reason: 'nodes' }
    for (const child of Array.isArray(node) ? node : children.map((key) => node[key])) stack.push([child, depth + 1])
  }
  return { ok: true }
}
export const hasForbiddenKeys = (value) => inspectPayload(value, { maxDepth: Infinity, maxNodes: Infinity }).reason === 'keys'
const ALLOWED = [/^https:\/\/bali-six-ebon\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/]
const vercelOrigin = () => (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(process.env.VERCEL_URL ?? '') ? `https://${process.env.VERCEL_URL}` : null)
const resolvedOrigin = () => resolveSiteOrigin(process.env)

export function createRateLimiter({ limit = 60, windowMs = 60_000, maxBuckets = 4096, now = () => Date.now() } = {}) {
  const hits = new Map()
  const check = (key) => {
    const t = now()
    if (!hits.has(key) && hits.size >= maxBuckets) {
      for (const [k, times] of hits) if (!times.some((time) => t - time < windowMs)) hits.delete(k)
      if (hits.size >= maxBuckets) hits.delete(hits.keys().next().value)
    }
    const recent = (hits.get(key) ?? []).filter((time) => t - time < windowMs)
    if (recent.length >= limit) {
      hits.delete(key); hits.set(key, recent)
      return { ok: false, remaining: 0, limit, retryAfter: Math.max(1, Math.ceil((recent[0] + windowMs - t) / 1000)) }
    }
    recent.push(t)
    hits.delete(key); hits.set(key, recent)
    return { ok: true, remaining: limit - recent.length, limit, retryAfter: 0 }
  }
  check.size = () => hits.size
  return check
}

const clientKey = (req) => {
  const raw = req.headers['x-vercel-forwarded-for'] ?? req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'] ?? ''
  const first = String(raw).split(',')[0].trim() || String(req.socket?.remoteAddress ?? '')
  return first.replace(/[^0-9a-zA-Z.:_-]/g, '').slice(0, 64) || 'unknown'
}

export const originAllowed = (origin) => origin === resolvedOrigin() || ALLOWED.some((re) => re.test(origin)) || origin === vercelOrigin() || (process.env.TACTO_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean).includes(origin)

export function send(res, status, headers, body) {
  res.statusCode = status
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(body)
}

export async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    const raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body)
    return Buffer.byteLength(raw, 'utf8') > MAX_BODY ? null : raw
  }
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_BODY) return null
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function guardPost(req, res, { limiter, errorBody }) {
  const origin = req.headers.origin
  const cors = { ...SECURE_HEADERS, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version', 'Access-Control-Max-Age': '600', 'Access-Control-Expose-Headers': 'X-RateLimit-Limit, X-RateLimit-Remaining, MCP-Protocol-Version', Vary: 'Origin' }
  const json = { ...SECURE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  const fail = (status, code, message, extra = {}) => { send(res, status, { ...json, ...cors, ...extra }, JSON.stringify(errorBody(code, message))); return null }
  if (origin !== undefined) {
    if (!originAllowed(origin)) return fail(403, -32000, 'Origin not allowed.')
    cors['Access-Control-Allow-Origin'] = origin
  }
  if (req.method === 'OPTIONS') { send(res, 204, { ...cors, 'Cache-Control': 'no-store' }, ''); return null }
  if (req.method !== 'POST') { send(res, 405, { ...json, ...cors, Allow: 'POST, OPTIONS' }, JSON.stringify({ error: 'Use POST.' })); return null }
  if (!/^application\/json/i.test(String(req.headers['content-type'] ?? ''))) return fail(415, -32000, 'Use Content-Type: application/json.')
  const limit = limiter(clientKey(req))
  cors['X-RateLimit-Limit'] = String(limit.limit)
  cors['X-RateLimit-Remaining'] = String(limit.remaining)
  if (!limit.ok) return fail(429, -32000, 'Too many requests.', { 'Retry-After': String(limit.retryAfter) })
  const raw = await readBody(req).catch(() => '')
  if (raw === null) return fail(413, -32000, 'Request body exceeds 32 KB.')
  let body
  try { body = JSON.parse(raw) } catch { return fail(400, -32700, 'Parse error: invalid JSON.') }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return fail(400, -32600, 'Expected a JSON object.')
  const inspected = inspectPayload(body)
  if (!inspected.ok) return fail(400, -32600, inspected.reason === 'keys' ? 'Disallowed keys in JSON body.' : 'JSON body is too deeply nested or contains too many elements.')
  return { body, cors, json }
}
