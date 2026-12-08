// Protecciones comunes de los endpoints de Tacto: origen, método, límite de peticiones y tamaño del cuerpo.
export const MAX_BODY = 32768
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SECURE_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'cross-origin' }

// Recorre el JSON sin recursión y detecta claves que permitirían contaminar prototipos.
export function hasForbiddenKeys(value) {
  const stack = [value]
  while (stack.length) {
    const node = stack.pop()
    if (node === null || typeof node !== 'object') continue
    if (Array.isArray(node)) { for (const item of node) stack.push(item); continue }
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_KEYS.has(key)) return true
      stack.push(node[key])
    }
  }
  return false
}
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

export const originAllowed = (origin) => ALLOWED.some((re) => re.test(origin)) || (process.env.TACTO_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean).includes(origin)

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

// Devuelve { body, cors, json } si la petición puede continuar; en cualquier otro caso ya respondió y devuelve null.
export async function guardPost(req, res, { limiter, errorBody }) {
  const origin = req.headers.origin
  const cors = { ...SECURE_HEADERS, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version', 'Access-Control-Max-Age': '600', Vary: 'Origin' }
  const json = { ...SECURE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  const fail = (status, code, message, extra = {}) => { send(res, status, { ...json, ...cors, ...extra }, JSON.stringify(errorBody(code, message))); return null }
  if (origin !== undefined) {
    if (!originAllowed(origin)) return fail(403, -32000, 'Origen no permitido.')
    cors['Access-Control-Allow-Origin'] = origin
  }
  if (req.method === 'OPTIONS') { send(res, 204, { ...cors, 'Cache-Control': 'no-store' }, ''); return null }
  if (req.method !== 'POST') { send(res, 405, { ...json, ...cors, Allow: 'POST, OPTIONS' }, JSON.stringify({ error: 'Usa POST.' })); return null }
  if (!/^application\/json/i.test(String(req.headers['content-type'] ?? ''))) return fail(415, -32000, 'Usa Content-Type: application/json.')
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'desconocida'
  const limit = limiter(ip)
  if (!limit.ok) return fail(429, -32000, 'Demasiadas solicitudes.', { 'Retry-After': String(limit.retryAfter) })
  const raw = await readBody(req).catch(() => null)
  if (raw === null) return fail(413, -32000, 'El cuerpo supera los 32 KB.')
  let body
  try { body = JSON.parse(raw) } catch { return fail(400, -32700, 'Error de análisis: JSON no válido.') }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return fail(400, -32600, 'Se esperaba un objeto JSON.')
  if (hasForbiddenKeys(body)) return fail(400, -32600, 'Claves no permitidas en el cuerpo JSON.')
  return { body, cors, json }
}
