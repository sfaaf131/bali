// Tacto Connect por HTTP (Streamable HTTP, solo POST): función de Vercel.
import { handleMcpMessage } from '../scripts/mcp-core.mjs'

const MAX_BODY = 32768
const ALLOWED = [/^https:\/\/bali-six-ebon\.vercel\.app$/, /^https:\/\/bali-[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/]

export function createRateLimiter({ limit = 60, windowMs = 60_000, now = () => Date.now() } = {}) {
  const hits = new Map()
  return (key) => {
    const t = now()
    const recent = (hits.get(key) ?? []).filter((time) => t - time < windowMs)
    if (recent.length >= limit) {
      hits.set(key, recent)
      return { ok: false, retryAfter: Math.max(1, Math.ceil((recent[0] + windowMs - t) / 1000)) }
    }
    recent.push(t)
    hits.set(key, recent)
    if (hits.size > 5000) for (const [k, times] of hits) if (!times.some((time) => t - time < windowMs)) hits.delete(k)
    return { ok: true, retryAfter: 0 }
  }
}
const limiter = createRateLimiter()

const originAllowed = (origin) => ALLOWED.some((re) => re.test(origin)) || (process.env.TACTO_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean).includes(origin)

function send(res, status, headers, body) {
  res.statusCode = status
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(body)
}

async function readBody(req) {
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

export default async function handler(req, res) {
  const origin = req.headers.origin
  const cors = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
  const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  if (origin !== undefined) {
    if (!originAllowed(origin)) return send(res, 403, { ...json, ...cors }, JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Origen no permitido.' } }))
    cors['Access-Control-Allow-Origin'] = origin
  }
  if (req.method === 'OPTIONS') return send(res, 204, { ...cors, 'Cache-Control': 'no-store' }, '')
  if (req.method !== 'POST') return send(res, 405, { ...json, ...cors, Allow: 'POST, OPTIONS' }, JSON.stringify({ error: 'Usa POST.' }))

  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'desconocida'
  const limit = limiter(ip)
  if (!limit.ok) return send(res, 429, { ...json, ...cors, 'Retry-After': String(limit.retryAfter) }, JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Demasiadas solicitudes.' } }))

  const raw = await readBody(req).catch(() => null)
  if (raw === null) return send(res, 413, { ...json, ...cors }, JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'El cuerpo supera los 32 KB.' } }))
  let message
  try { message = JSON.parse(raw) } catch {
    return send(res, 400, { ...json, ...cors }, JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Error de análisis: JSON no válido.' } }))
  }
  if (message === null || typeof message !== 'object' || Array.isArray(message)) {
    return send(res, 400, { ...json, ...cors }, JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Se esperaba un objeto JSON-RPC.' } }))
  }
  const response = await handleMcpMessage(message, { origin: process.env.TACTO_ORIGIN })
  if (response === null) return send(res, 202, { ...cors, 'Cache-Control': 'no-store' }, '')
  return send(res, 200, { ...json, ...cors }, JSON.stringify(response))
}
