import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { DNA_PRESETS, toAgentContext, toCssTokens, toTailwindTheme, validateDna } from '../src/lib/dna.ts'
import * as runtime from './dna-runtime.mjs'
import handler, { createRateLimiter } from '../api/mcp.mjs'

const root = new URL('..', import.meta.url).pathname

function startStdio() {
  const child = spawn(process.execPath, ['scripts/mcp-server.mjs'], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] })
  const lines = []
  const waiting = new Map()
  let buffer = ''
  child.stdout.on('data', (chunk) => {
    buffer += chunk
    let i
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i)
      buffer = buffer.slice(i + 1)
      lines.push(line)
      const msg = JSON.parse(line)
      waiting.get(msg.id)?.(msg)
    }
  })
  let n = 0
  return {
    lines,
    send: (method, params) => new Promise((resolve) => { const id = ++n; waiting.set(id, resolve); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`) }),
    notify: (method) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`),
    raw: (text) => child.stdin.write(`${text}\n`),
    close: () => new Promise((resolve) => { child.on('close', resolve); child.stdin.end() }),
  }
}

const call = async (s, name, args) => {
  const res = await s.send('tools/call', { name, arguments: args })
  return res.result
}
const body = (r) => r.content[0].text

test('stdio server runs a real MCP session', async () => {
  const s = startStdio()
  const init = await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
  assert.equal(init.result.protocolVersion, '2025-03-26')
  assert.deepEqual(init.result.serverInfo, { name: 'tacto-connect', version: '2.0.0-rc.1' })
  assert.deepEqual(init.result.capabilities.tools, { listChanged: false })
  assert.equal((await s.send('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25')
  const before = s.lines.length
  s.notify('notifications/initialized')
  assert.deepEqual((await s.send('ping')).result, {})
  assert.equal(s.lines.length, before + 1, "la notificación no produce salida")

  const tools = (await s.send('tools/list')).result.tools
  assert.deepEqual(tools.map((t) => t.name), ['search_components', 'get_component', 'get_design_system', 'get_layout_recipe', 'inspect_design_consistency', 'export_design_context'])
  for (const t of tools) {
    assert.deepEqual(t.annotations, { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false })
    assert.equal(t.inputSchema.type, 'object')
    assert.equal(t.inputSchema.additionalProperties, false)
  }

  const search = JSON.parse(body(await call(s, 'search_components', { query: 'dial' })))
  assert.ok(search.results.some((r) => r.slug === 'tactile-dial'))
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Bencho', limit: 50 }))).total, 43)
  assert.equal((await call(s, 'search_components', { limit: 500 })).isError, true)
  assert.ok(JSON.parse(body(await call(s, 'search_components', { query: 'codigo' }))).results.length >= 2)

  const component = JSON.parse(body(await call(s, 'get_component', { slug: 'tactile-dial' })))
  assert.match(component.install, /^npx shadcn@latest add https?:\/\/.+\/r\/tactile-dial\.json$/)
  assert.ok(component.files.find((f) => f.path === 'src/blocks/TactileDial.tsx').content.includes('export default function TactileDial'))
  assert.ok(component.files.some((f) => f.shared && f.content === undefined))
  assert.equal((await call(s, 'get_component', { slug: '../../package.json' })).isError, true)
  assert.equal((await call(s, 'get_component', { slug: 'no-existe' })).isError, true)
  assert.equal((await call(s, 'get_component', {})).isError, true)
  assert.equal((await call(s, 'get_component', { slug: 'tactile-dial', extra: 1 })).isError, true)

  const dtcg = JSON.parse(body(await call(s, 'get_design_system', { skin: 'tacto', format: 'dtcg' })))
  assert.equal(dtcg.$schema, 'https://www.designtokens.org/tr/2025.10/format/')
  assert.equal(dtcg.color.light.accent.$value.colorSpace, 'srgb')
  assert.equal(dtcg.color.light.accent.$value.components.length, 3)
  assert.match(dtcg.color.light.accent.$value.hex, /^#[0-9a-f]{6}$/)
  assert.match(body(await call(s, 'get_design_system', { skin: 'cobalto', format: 'css' })), /--accent: #2f5bff/)
  assert.match(body(await call(s, 'get_design_system', { format: 'tailwind' })), /@theme/)
  assert.match(body(await call(s, 'get_design_system', { format: 'summary' })), /Resorte elastico/)
  assert.equal((await call(s, 'get_design_system', { skin: 'neon' })).isError, true)

  const recipe = JSON.parse(body(await call(s, 'get_layout_recipe', { recipeId: 'agent-console' })))
  assert.ok(recipe.gridSpec && recipe.compositionRules.length && recipe.antiPatterns.length)
  assert.equal(JSON.parse(body(await call(s, 'get_layout_recipe', {}))).total, 5)
  assert.equal((await call(s, 'get_layout_recipe', { recipeId: 'x' })).isError, true)

  const weak = JSON.parse(body(await call(s, 'inspect_design_consistency', { light: { muted: '#dddddd' } })))
  assert.equal(weak.valid, false)
  assert.ok(weak.issues.some((i) => i.code === 'CONTRAST_MUTED_BG' && i.severity === 'error'))
  const good = JSON.parse(body(await call(s, 'inspect_design_consistency', { skin: 'lima' })))
  assert.equal(good.valid, true)
  assert.equal((await call(s, 'inspect_design_consistency', { light: { muted: 'rojo' } })).isError, true)
  assert.equal((await call(s, 'inspect_design_consistency', { stiffness: -1 })).isError, true)

  const brief = body(await call(s, 'export_design_context', { slugs: ['tactile-dial', 'morph-pill'], recipeId: 'agent-console', origin: 'https://ejemplo.dev' }))
  assert.match(brief, /npx shadcn@latest add https:\/\/ejemplo\.dev\/r\/tactile-dial\.json https:\/\/ejemplo\.dev\/r\/morph-pill\.json/)
  assert.ok(brief.includes('## Tokens') && brief.includes('Píldora de estado'))
  assert.equal((await call(s, 'export_design_context', { slugs: [] })).isError, true)
  assert.equal((await call(s, 'export_design_context', { slugs: ['tactile-dial', '../x'] })).isError, true)
  assert.equal((await s.send('tools/call', { name: 'borrar_todo', arguments: {} })).error.code, -32602)

  const list = (await s.send('resources/list')).result.resources
  assert.deepEqual(list.map((r) => r.uri), ['tacto://catalog', 'tacto://recipes', 'tacto://llms', 'tacto://dna/tacto', 'tacto://dna/cobalto', 'tacto://dna/bosque', 'tacto://dna/chicle', 'tacto://dna/lima'])
  const catalog = (await s.send('resources/read', { uri: 'tacto://catalog' })).result.contents[0]
  assert.equal(catalog.mimeType, 'application/json')
  assert.equal(JSON.parse(catalog.text).total, 121)
  assert.equal((await s.send('resources/read', { uri: 'tacto://llms' })).result.contents[0].mimeType, 'text/markdown')
  assert.equal(JSON.parse((await s.send('resources/read', { uri: 'tacto://dna/tacto' })).result.contents[0].text).$extensions['dev.tacto'].id, 'tacto')
  assert.equal((await s.send('resources/read', { uri: 'tacto://secreto' })).error.code, -32002)
  assert.equal((await s.send('resources/read', { uri: 'file:///etc/passwd' })).error.code, -32002)
  assert.equal((await s.send('nada/nada')).error.code, -32601)

  const parse = new Promise((resolve) => { const t = setInterval(() => { const last = s.lines.at(-1); if (last && JSON.parse(last).error?.code === -32700) { clearInterval(t); resolve(JSON.parse(last)) } }, 10) })
  s.raw('{no es json')
  assert.equal((await parse).id, null)
  assert.ok(s.lines.every((line) => JSON.parse(line).jsonrpc === '2.0'), 'stdout solo contiene JSON-RPC')
  await s.close()
})

test('the generated runtime matches src/lib/dna.ts', () => {
  for (const [skin, dna] of Object.entries(DNA_PRESETS)) {
    assert.equal(runtime.toCssTokens(dna), toCssTokens(dna), skin)
    assert.equal(runtime.toTailwindTheme(dna), toTailwindTheme(dna), skin)
    assert.equal(runtime.toAgentContext(dna, { recipeId: 'workbench-split' }), toAgentContext(dna, { recipeId: 'workbench-split' }), skin)
    assert.deepEqual(runtime.validateDna(dna), validateDna(dna), skin)
  }
})

let server
let url
before(async () => {
  server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  url = `http://127.0.0.1:${server.address().port}/api/mcp`
})
after(() => new Promise((resolve) => server.close(resolve)))

let ipCounter = 0
const post = (payload, headers = {}, raw) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.51.100.${++ipCounter}`, ...headers }, body: raw ?? JSON.stringify(payload) })

test('http endpoint answers JSON-RPC over POST', async () => {
  const init = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25' } })
  assert.equal(init.status, 200)
  assert.match(init.headers.get('content-type'), /^application\/json; charset=utf-8$/)
  assert.equal(init.headers.get('cache-control'), 'no-store')
  assert.equal((await init.json()).result.serverInfo.name, 'tacto-connect')
  const tool = await post({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_layout_recipe', arguments: { recipeId: 'instrument-hero' } } })
  assert.equal(tool.status, 200)
  assert.equal(JSON.parse((await tool.json()).result.content[0].text).id, 'instrument-hero')
  const note = await post({ jsonrpc: '2.0', method: 'notifications/initialized' })
  assert.equal(note.status, 202)
  assert.equal(await note.text(), '')
  assert.equal((await post(null, {}, '{roto')).status, 400)
  assert.equal((await post(null, {}, '[1,2]')).status, 400)
})

test('http endpoint rejects other methods and handles preflight', async () => {
  const get = await fetch(url)
  assert.equal(get.status, 405)
  assert.equal(get.headers.get('allow'), 'POST, OPTIONS')
  const options = await fetch(url, { method: 'OPTIONS' })
  assert.equal(options.status, 204)
  assert.equal(options.headers.get('access-control-allow-methods'), 'POST, OPTIONS')
  assert.equal(options.headers.get('access-control-allow-headers'), 'Content-Type, Accept, MCP-Protocol-Version')
})

test('http endpoint validates the Origin header', async () => {
  const ping = { jsonrpc: '2.0', id: 1, method: 'ping' }
  assert.equal((await post(ping, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await post(ping, { origin: 'https://bali-six-ebon.vercel.app.evil.example' })).status, 403)
  assert.equal((await post(ping, { origin: 'http://localhost.evil.example' })).status, 403)
  const allowed = await post(ping, { origin: 'https://bali-six-ebon.vercel.app' })
  assert.equal(allowed.status, 200)
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://bali-six-ebon.vercel.app')
  assert.equal((await post(ping, { origin: 'https://bali-git-tacto-platform.vercel.app' })).status, 200)
  assert.equal((await post(ping, { origin: 'https://other-tenant.vercel.app' })).status, 403)
  assert.equal((await post(ping, { origin: 'http://localhost:5173' })).status, 200)
  assert.equal((await post(ping, { origin: 'http://127.0.0.1:4173' })).status, 200)
  assert.equal((await fetch(url, { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).status, 403)
})

test('http endpoint supports pre-parsed req.body like Vercel serverless runtime', async () => {
  const headers = {}
  let body = ''
  const res = { statusCode: 0, setHeader(k, v) { headers[k.toLowerCase()] = v }, end(s) { body = s } }
  const req = { method: 'POST', headers: { 'x-forwarded-for': '198.51.100.9' }, body: { jsonrpc: '2.0', id: 7, method: 'ping' }, on() {} }
  await handler(req, res)
  assert.equal(res.statusCode, 200)
  assert.deepEqual(JSON.parse(body), { jsonrpc: '2.0', id: 7, result: {} })
})

test('http endpoint caps the body size', async () => {
  const big = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', params: { pad: 'x'.repeat(40000) } })
  assert.equal((await post(null, {}, big)).status, 413)
  const small = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', params: { pad: 'x'.repeat(30000) } })
  assert.equal((await post(null, {}, small)).status, 200)
})

test('http endpoint rate-limits per IP', async () => {
  const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
  const headers = { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.77, 10.0.0.1' }
  let last
  for (let i = 0; i < 61; i++) last = await fetch(url, { method: 'POST', headers, body: ping })
  assert.equal(last.status, 429)
  assert.ok(Number(last.headers.get('retry-after')) >= 1)
  const other = await fetch(url, { method: 'POST', headers: { ...headers, 'x-forwarded-for': '203.0.113.78' }, body: ping })
  assert.equal(other.status, 200)
})

test('createRateLimiter uses a sliding window', () => {
  let now = 0
  const limit = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now })
  assert.equal(limit('a').ok, true)
  assert.equal(limit('a').ok, true)
  const blocked = limit('a')
  assert.equal(blocked.ok, false)
  assert.equal(blocked.retryAfter, 1)
  assert.equal(limit('b').ok, true)
  now = 1001
  assert.equal(limit('a').ok, true)
})
