import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { DNA_PRESETS, toAgentContext, toCssTokens, toTailwindTheme, validateDna } from '../src/lib/dna.ts'
import * as runtime from './dna-runtime.mjs'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRateLimiter as createLimiter, hasForbiddenKeys, inspectPayload } from '../api/_guard.mjs'
import engine from '../api/engine.mjs'
import handler, { createRateLimiter } from '../api/mcp.mjs'
import { advertisedSlugs, checkConsumer } from './compiler-consumer.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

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
    kill: () => child.kill(),
    lines,
    send: (method, params) => new Promise((resolve) => { const id = ++n; waiting.set(id, resolve); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`) }),
    notify: (method) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`),
    raw: (text) => child.stdin.write(`${text}\n`),
    close: () => new Promise((resolve) => { child.on('close', resolve); child.stdin.end() }),
  }
}

const FLAWED = {
  css: '.hero { background: linear-gradient(135deg, #7c3aed, #4f46e5); color: #ff00aa; animation: spin 1s infinite; } @keyframes spin { to { transform: rotate(1turn) } }',
  tsx: 'export const A = () => <div onClick={() => go()}>Ir</div>; export const B = () => <p dangerouslySetInnerHTML={{ __html: x }} />',
}

const call = async (s, name, args) => {
  const res = await s.send('tools/call', { name, arguments: args })
  return res.result
}
const body = (r) => r.content[0].text

test('stdio server runs a real MCP session', async () => {
  const s = startStdio()
  try {
  const init = await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
  assert.equal(init.result.protocolVersion, '2025-03-26')
  assert.deepEqual(init.result.serverInfo, { name: 'tacto-connect', version: '2.1.0' })
  assert.deepEqual(init.result.capabilities.tools, { listChanged: false })
  assert.equal((await s.send('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25')
  assert.equal((await s.send('initialize', { protocolVersion: '2025-06-18' })).result.protocolVersion, '2025-06-18')
  const before = s.lines.length
  s.notify('notifications/initialized')
  assert.deepEqual((await s.send('ping')).result, {})
  assert.equal(s.lines.length, before + 1, "la notificación no produce salida")

  const tools = (await s.send('tools/list')).result.tools
  assert.deepEqual(tools.map((t) => t.name), ['search_components', 'get_component', 'get_design_system', 'get_layout_recipe', 'inspect_design_consistency', 'export_design_context', 'compile_design_spec', 'validate_design_spec', 'audit_existing_css'])
  for (const t of tools) {
    assert.deepEqual(t.annotations, { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false })
    assert.equal(t.inputSchema.type, 'object')
    assert.equal(t.inputSchema.additionalProperties, false)
  }

  const search = JSON.parse(body(await call(s, 'search_components', { query: 'context' })))
  assert.ok(search.results.some((r) => r.slug === 'context-meter'))
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Tacto', limit: 50 }))).total, 54)
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Bencho', limit: 50 }))).total, 43)
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'SmoothUI', limit: 50 }))).total, 9)
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Motion Primitives', limit: 50 }))).total, 2)
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Magic UI', limit: 50 }))).total, 2)
  assert.equal(JSON.parse(body(await call(s, 'search_components', { origin: 'Magic UI / Motion Primitives', limit: 50 }))).total, 1)
  assert.equal((await call(s, 'search_components', { limit: 500 })).isError, true)
  assert.ok(JSON.parse(body(await call(s, 'search_components', { query: 'code' }))).results.length >= 2)

  const component = JSON.parse(body(await call(s, 'get_component', { slug: 'prompt-box' })))
  assert.match(component.install, /^npx shadcn@latest add https?:\/\/.+\/r\/prompt-box\.json$/)
  assert.ok(component.files.find((f) => f.path === 'components/tacto/PromptBox.tsx').content.includes('export default function PromptBox'))
  assert.ok(component.files.some((f) => f.shared && f.content === undefined))
  assert.ok(component.files.every((f) => !f.shared || f.content === undefined), JSON.stringify(component.files.filter((f) => f.shared && f.content !== undefined).map((f) => f.path)))
  assert.equal((await call(s, 'get_component', { slug: '../../package.json' })).isError, true)
  assert.equal((await call(s, 'get_component', { slug: 'no-existe' })).isError, true)
  assert.equal((await call(s, 'get_component', {})).isError, true)
  assert.equal((await call(s, 'get_component', { slug: 'prompt-box', extra: 1 })).isError, true)

  const dtcg = JSON.parse(body(await call(s, 'get_design_system', { skin: 'tacto', format: 'dtcg' })))
  assert.equal(dtcg.$schema, 'https://www.designtokens.org/tr/2025.10/format/')
  assert.equal(dtcg.color.light.accent.$value.colorSpace, 'srgb')
  assert.equal(dtcg.color.light.accent.$value.components.length, 3)
  assert.match(dtcg.color.light.accent.$value.hex, /^#[0-9a-f]{6}$/)
  assert.match(body(await call(s, 'get_design_system', { skin: 'cobalto', format: 'css' })), /--accent: #2f5bff/)
  assert.match(body(await call(s, 'get_design_system', { format: 'tailwind' })), /@theme/)
  assert.match(body(await call(s, 'get_design_system', { format: 'summary' })), /Spring elastic/)
  assert.equal((await call(s, 'get_design_system', { skin: 'neon' })).isError, true)

  const recipe = JSON.parse(body(await call(s, 'get_layout_recipe', { recipeId: 'agent-console' })))
  assert.ok(recipe.gridSpec && recipe.compositionRules.length && recipe.antiPatterns.length)
  assert.match(recipe.install, /^npx shadcn@latest add https?:\/\/.+\/r\/[a-z0-9-]+\.json/)
  for (const slug of recipe.recommendedBlocks) assert.ok(recipe.install.includes(`/r/${slug}.json`), slug)
  assert.equal(recipe.install.split(' ').length, recipe.recommendedBlocks.length + 3)
  assert.equal(typeof recipe.requiresCore, 'boolean')
  assert.equal(JSON.parse(body(await call(s, 'get_layout_recipe', {}))).total, 5)
  assert.equal((await call(s, 'get_layout_recipe', { recipeId: 'x' })).isError, true)

  const weak = JSON.parse(body(await call(s, 'inspect_design_consistency', { light: { muted: '#dddddd' } })))
  assert.equal(weak.valid, false)
  assert.ok(weak.issues.some((i) => i.code === 'CONTRAST_MUTED_BG' && i.severity === 'error'))
  const good = JSON.parse(body(await call(s, 'inspect_design_consistency', { skin: 'lima' })))
  assert.equal(good.valid, true)
  assert.equal((await call(s, 'inspect_design_consistency', { light: { muted: 'rojo' } })).isError, true)
  assert.equal((await call(s, 'inspect_design_consistency', { stiffness: -1 })).isError, true)

  const brief = body(await call(s, 'export_design_context', { slugs: ['context-meter', 'huddle'], recipeId: 'agent-console', origin: 'http://localhost:3000' }))
  assert.match(brief, /npx shadcn@latest add http:\/\/localhost:3000\/r\/context-meter\.json http:\/\/localhost:3000\/r\/huddle\.json/)
  assert.ok(brief.includes('## Tokens') && brief.includes('context-meter'))
  const recipeBrief = body(await call(s, 'export_design_context', { recipeId: 'agent-console' }))
  assert.ok(recipeBrief.includes('## Layout: Agent console') && recipeBrief.includes('## Selected blocks'))
  for (const slug of recipe.recommendedBlocks) assert.ok(recipeBrief.includes(slug), slug)
  assert.match(recipeBrief, new RegExp(`npx shadcn@latest add .*${recipe.recommendedBlocks[0]}\\.json`))
  assert.equal((await call(s, 'export_design_context', {})).isError, true)
  const compiled = JSON.parse(body(await call(s, 'compile_design_spec', { prompt: 'Un dashboard de métricas para una fintech', name: 'Fintech', includeFiles: true })))
  assert.equal(compiled.spec.archetype, 'dashboard')
  assert.equal(compiled.validation.valid, true)
  assert.deepEqual(Object.keys(compiled.files), ['src/App.tsx', 'src/tokens.css', 'tacto.spec.json', 'tacto.dna.json', 'AGENTS.md'])
  assert.match(compiled.install, /^npx shadcn@latest add https?:\/\/.+\/r\/[a-z0-9-]+\.json/)
  assert.equal(typeof compiled.requiresCore, 'boolean')
  assert.equal(JSON.parse(body(await call(s, 'compile_design_spec', { prompt: 'x' }))).files, undefined)
  assert.equal((await call(s, 'compile_design_spec', {})).isError, true)
  assert.equal((await call(s, 'compile_design_spec', { prompt: 'x', archetype: 'blog' })).isError, true)
  assert.equal((await call(s, 'compile_design_spec', { prompt: 'x'.repeat(601) })).isError, true)
  const broken = structuredClone(compiled.spec)
  broken.pages[0].sections[0].blocks = ['bloque-que-no-existe']
  const verdict = JSON.parse(body(await call(s, 'validate_design_spec', { spec: broken })))
  assert.equal(verdict.valid, false)
  assert.ok(verdict.issues.some((i) => i.code === 'UNKNOWN_BLOCK'))
  assert.equal(JSON.parse(body(await call(s, 'validate_design_spec', { spec: compiled.spec }))).valid, true)
  assert.equal((await call(s, 'validate_design_spec', { spec: { hola: 1 } })).isError, true)
  assert.equal((await call(s, 'validate_design_spec', { spec: 'texto' })).isError, true)
  const audit = JSON.parse(body(await call(s, 'audit_existing_css', FLAWED)))
  for (const code of ['PURPLE_GRADIENT_SLOP', 'NON_SEMANTIC_CLICK', 'UNSAFE_HTML_SINK', 'MISSING_REDUCED_MOTION']) assert.ok(audit.findings.some((f) => f.code === code), code)
  assert.equal((await call(s, 'audit_existing_css', {})).isError, true)
  assert.equal((await call(s, 'audit_existing_css', { css: 'x'.repeat(20001) })).isError, true)
  assert.equal((await call(s, 'export_design_context', { slugs: [] })).isError, true)
  assert.equal((await call(s, 'export_design_context', { slugs: ['context-meter', '../x'] })).isError, true)
  assert.equal((await s.send('tools/call', { name: 'borrar_todo', arguments: {} })).error.code, -32602)

  const list = (await s.send('resources/list')).result.resources
  assert.deepEqual(list.map((r) => r.uri), ['tacto://catalog', 'tacto://recipes', 'tacto://llms', 'tacto://skill', 'tacto://dna/tacto', 'tacto://dna/cobalto', 'tacto://dna/bosque', 'tacto://dna/chicle', 'tacto://dna/lima'])
  const catalog = (await s.send('resources/read', { uri: 'tacto://catalog' })).result.contents[0]
  assert.equal(catalog.mimeType, 'application/json')
  assert.equal(JSON.parse(catalog.text).total, 111)
  assert.equal((await s.send('resources/read', { uri: 'tacto://llms' })).result.contents[0].mimeType, 'text/markdown')
  const skillRes = (await s.send('resources/read', { uri: 'tacto://skill' })).result.contents[0]
  assert.equal(skillRes.mimeType, 'text/markdown')
  assert.match(skillRes.text, /^---\nname: tacto\n/)
  const templates = (await s.send('resources/templates/list')).result.resourceTemplates
  assert.deepEqual(templates.map((t) => t.uriTemplate), ['tacto://block/{slug}', 'tacto://dna/{skin}'])
  const blockRes = (await s.send('resources/read', { uri: 'tacto://block/prompt-box' })).result.contents[0]
  assert.equal(blockRes.mimeType, 'application/json')
  assert.equal(JSON.parse(blockRes.text).slug, 'prompt-box')
  assert.equal((await s.send('resources/read', { uri: 'tacto://block/no-existe' })).error.code, -32002)
  assert.equal((await s.send('resources/read', { uri: 'tacto://block/../../package.json' })).error.code, -32002)
  assert.equal(JSON.parse((await s.send('resources/read', { uri: 'tacto://dna/tacto' })).result.contents[0].text).$extensions['dev.tacto'].id, 'tacto')
  assert.equal((await s.send('resources/read', { uri: 'tacto://secreto' })).error.code, -32002)
  assert.equal((await s.send('resources/read', { uri: 'file:///etc/passwd' })).error.code, -32002)

  const promptsList = (await s.send('prompts/list')).result.prompts
  assert.deepEqual(promptsList.map((p) => p.name), ['pick-block', 'build-page', 'audit-ui'])
  const picked = (await s.send('prompts/get', { name: 'pick-block', arguments: { need: 'destructive confirm' } })).result
  assert.equal(picked.messages[0].role, 'user')
  assert.match(picked.messages[0].content.text, /destructive confirm/)
  const built = (await s.send('prompts/get', { name: 'build-page', arguments: { prompt: 'AI workspace', archetype: 'agent-console', skin: 'lima' } })).result
  assert.match(built.messages[0].content.text, /agent-console/)
  const audited = (await s.send('prompts/get', { name: 'audit-ui', arguments: { skin: 'cobalto' } })).result
  assert.match(audited.messages[0].content.text, /cobalto/)
  assert.equal((await s.send('prompts/get', { name: 'pick-block', arguments: {} })).error.code, -32602)
  assert.equal((await s.send('prompts/get', { name: 'unknown-prompt', arguments: {} })).error.code, -32602)
  assert.equal((await s.send('nada/nada')).error.code, -32601)

  const parse = new Promise((resolve) => { const t = setInterval(() => { const last = s.lines.at(-1); if (last && JSON.parse(last).error?.code === -32700) { clearInterval(t); resolve(JSON.parse(last)) } }, 10) })
  s.raw('{no es json')
  assert.equal((await parse).id, null)
  assert.ok(s.lines.every((line) => JSON.parse(line).jsonrpc === '2.0'), 'stdout solo contiene JSON-RPC')
  await s.close()
  } finally {
    s.kill()
  }
})

test('stdio server rejects hostile or oversized lines without crashing', async () => {
  const s = startStdio()
  try {
    const init = await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    assert.equal(init.result.protocolVersion, '2025-03-26')
    s.raw('{"jsonrpc":"2.0","id":90,"method":"ping","__proto__":{}}')
    s.raw('{"jsonrpc":"2.0","id":91,"method":"ping","params":' + '{"a":'.repeat(20) + '1' + '}'.repeat(20) + '}')
    s.raw('{"jsonrpc":"2.0","id":92,"method":"ping","params":{"pad":"' + 'x'.repeat(33000) + '"}}')
    s.raw('[1,2,3]')
    const waitFor = (id) => new Promise((resolve, reject) => {
      const started = Date.now()
      const tick = () => {
        const line = s.lines.map((l) => { try { return JSON.parse(l) } catch { return null } }).find((m) => m?.id === id)
        if (line) return resolve(line)
        if (Date.now() - started > 5000) return reject(new Error(`sin respuesta para id ${id}`))
        setTimeout(tick, 10)
      }
      tick()
    })
    for (const id of [90, 91]) {
      const msg = await waitFor(id)
      assert.equal(msg.error.code, -32600, `id ${id}`)
    }
    const oversized = await new Promise((resolve, reject) => {
      const started = Date.now()
      const tick = () => {
        const line = s.lines.map((l) => { try { return JSON.parse(l) } catch { return null } }).find((m) => m?.error?.message === 'Message exceeds 32 KB limit.')
        if (line) return resolve(line)
        if (Date.now() - started > 5000) return reject(new Error('sin respuesta para la línea grande'))
        setTimeout(tick, 10)
      }
      tick()
    })
    assert.equal(oversized.error.code, -32600)
    assert.equal(oversized.id, null)
    const pong = await s.send('ping')
    assert.deepEqual(pong.result, {}, 'el servidor sigue vivo tras los mensajes hostiles')
  } finally {
    s.kill()
  }
})

test('the generated runtime matches src/lib/dna.ts', () => {
  for (const [skin, dna] of Object.entries(DNA_PRESETS)) {
    assert.equal(runtime.toCssTokens(dna), toCssTokens(dna), skin)
    assert.equal(runtime.toTailwindTheme(dna), toTailwindTheme(dna), skin)
    assert.equal(runtime.toAgentContext(dna, { recipeId: 'workbench-split' }), toAgentContext(dna, { recipeId: 'workbench-split' }), skin)
    for (const requiresCore of [true, false]) {
      assert.equal(runtime.toAgentContext(dna, { requiresCore }), toAgentContext(dna, { requiresCore }), `${skin} requiresCore=${requiresCore}`)
    }
    assert.ok(toAgentContext(dna).includes('components/tacto/blocks.css'), `${skin} omitted option keeps core setup`)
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
  assert.equal(init.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'")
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
  assert.equal((await post(ping, { origin: 'https://bali-evil.vercel.app' })).status, 403)
  assert.equal((await post(ping, { origin: 'https://bali-git-tacto-platform.vercel.app' })).status, 403)
  assert.equal((await post(ping, { origin: 'https://other-tenant.vercel.app' })).status, 403)
  assert.equal((await post(ping, { origin: 'http://localhost:5173' })).status, 200)
  assert.equal((await post(ping, { origin: 'http://127.0.0.1:4173' })).status, 200)
  assert.equal((await fetch(url, { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).status, 403)
  const previous = process.env.VERCEL_URL
  try {
    process.env.VERCEL_URL = 'bali-git-tacto-platform.vercel.app'
    assert.equal((await post(ping, { origin: 'https://bali-git-tacto-platform.vercel.app' })).status, 200)
    assert.equal((await post(ping, { origin: 'https://bali-evil.vercel.app' })).status, 403)
  } finally {
    if (previous === undefined) delete process.env.VERCEL_URL
    else process.env.VERCEL_URL = previous
  }
  assert.equal((await post(ping, { origin: 'https://bali-git-tacto-platform.vercel.app' })).status, 403)
  const previousUrl = process.env.TACTO_URL
  const previousAllowed = process.env.TACTO_ALLOWED_ORIGINS
  try {
    process.env.TACTO_URL = 'https://custom.example'
    assert.equal((await post(ping, { origin: 'https://custom.example' })).status, 200)
    process.env.TACTO_ALLOWED_ORIGINS = 'https://allowed.example, https://second.example'
    assert.equal((await post(ping, { origin: 'https://allowed.example' })).status, 200)
    assert.equal((await post(ping, { origin: 'https://second.example' })).status, 200)
    assert.equal((await post(ping, { origin: 'https://denied.example' })).status, 403)
  } finally {
    if (previousUrl === undefined) delete process.env.TACTO_URL
    else process.env.TACTO_URL = previousUrl
    if (previousAllowed === undefined) delete process.env.TACTO_ALLOWED_ORIGINS
    else process.env.TACTO_ALLOWED_ORIGINS = previousAllowed
  }
})

test('http endpoint supports pre-parsed req.body like Vercel serverless runtime', async () => {
  const headers = {}
  let body = ''
  const res = { statusCode: 0, setHeader(k, v) { headers[k.toLowerCase()] = v }, end(s) { body = s } }
  const req = { method: 'POST', headers: { 'x-forwarded-for': '198.51.100.9', 'content-type': 'application/json' }, body: { jsonrpc: '2.0', id: 7, method: 'ping' }, on() {} }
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

const rpc = async (payload) => (await (await post(payload)).json())



test('get_component strips embedded image payloads from responses while the bundle stays intact', async () => {
  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const component = JSON.parse(body(await call(s, 'get_component', { slug: 'image-compare' })))
    const sources = component.files.filter((f) => f.content).map((f) => f.content).join('\n')
    assert.ok(sources.length > 0, 'component code is still returned')
    const blobs = sources.match(/data:image\/[^,\s"']+;base64,[A-Za-z0-9+/=]{2000,}/g) ?? []
    assert.equal(blobs.length, 0, 'multi-KB base64 payloads must not bloat the tool response')
    assert.ok(sources.includes('export'), 'code structure is preserved for the agent')
    const onDisk = JSON.parse(readFileSync(join(root, 'public/r/image-compare.json'), 'utf8'))
    assert.ok(onDisk.files.some((f) => typeof f.content === 'string' && f.content.includes('data:image/')), 'the install bundle itself keeps the embedded images verbatim')
  } finally {
    s.kill()
  }
})

test('export_design_context rejects foreign registry origins', async () => {
  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const evil = await call(s, 'export_design_context', { slugs: ['prompt-box'], origin: 'https://evil-registry.example.com' })
    assert.equal(evil.isError, true, 'a foreign registry origin must be rejected: the brief embeds agent-facing install commands')
    const foreignHttp = await call(s, 'export_design_context', { slugs: ['prompt-box'], origin: 'http://insecure-mirror.example.com' })
    assert.equal(foreignHttp.isError, true)
    for (const good of ['http://localhost:3000', 'http://127.0.0.1:4321']) {
      const reply = await call(s, 'export_design_context', { slugs: ['prompt-box'], origin: good })
      assert.ok(!reply.isError, `loopback origin ${good} stays allowed for local development`)
      assert.ok(body(reply).includes(`${good}/r/prompt-box.json`))
    }
    const own = await call(s, 'export_design_context', { slugs: ['prompt-box'] })
    assert.ok(!own.isError && body(own).includes('/r/prompt-box.json'), 'default server origin keeps working')
  } finally {
    s.kill()
  }
})

test('tacto CLI rejects non-localhost http origins for installs', () => {
  const run = (args) => spawnSync(process.execPath, ['bin/tacto.mjs', ...args], { cwd: root, encoding: 'utf8' })
  const evil = run(['add', 'prompt-box', '--origin', 'http://evil.example.com', '--dry-run'])
  assert.notEqual(evil.status, 0, 'plaintext http registry origins are a MITM supply-chain vector')
  const evilInfo = run(['info', 'prompt-box', '--origin', 'http://evil.example.com'])
  assert.notEqual(evilInfo.status, 0)
  const local = run(['add', 'prompt-box', '--origin', 'http://localhost:4173', '--dry-run'])
  assert.equal(local.status, 0, local.stderr)
  const secure = run(['add', 'prompt-box', '--origin', 'https://mirror.example.com', '--dry-run'])
  assert.equal(secure.status, 0, secure.stderr)
})

test('MCP installation guidance matches installed targets', async () => {
  const readBundle = slug => JSON.parse(readFileSync(join(root, 'public/r', `${slug}.json`), 'utf8'))
  const { items } = readBundle('catalog')
  const origin = 'http://localhost:4173'
  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const verify = async (slugs, paired = false, recipeId) => {
      const selection = [...new Set(slugs)]
      const targets = new Set(selection.flatMap(slug => {
        const names = readBundle(slug).files.map(f => f.target)
        assert.ok(names.includes('components/tacto/LICENSES.txt'), slug)
        return names
      }))
      const css = 'components/tacto/blocks.css', feel = 'components/tacto/lib/feel.tsx'
      const core = targets.has(css)
      assert.equal(targets.has(feel), core)
      const args = { slugs, origin, ...(recipeId ? { recipeId } : {}) }
      const reply = await call(s, 'export_design_context', args)
      assert.ok(reply && !reply.isError)
      const brief = body(reply)
      if (paired) {
        const web = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'export_design_context', arguments: args } })
        assert.ok(!web.error && web.result && !web.result.isError)
        assert.equal(body(web.result), brief)
      }
      const install = brief.split('## Installation\n')[1]?.split('\n## Avoid')[0]
      assert.ok(install?.trim())
      assert.equal(brief.split('## Installation\n').length, 2)
      for (const term of [css, feel, '<FeelProvider>']) assert.equal(install.split(term).length - 1, Number(core), `${slugs}: ${term}`)
      if (!core) assert.ok(install.includes('components/tacto/LICENSES.txt'))
      const motion = brief.split('## Motion\n')[1]?.split('\n## Audio')[0]
      assert.ok(motion?.includes('prefers-reduced-motion'))
      assert.equal(motion.includes('useFeel().spring'), core)
      assert.deepEqual(brief.split('\n').filter(line => line.startsWith('npx shadcn@latest add ')), [`npx shadcn@latest add ${selection.map(slug => `${origin}/r/${slug}.json`).join(' ')}`])
      for (const heading of ['## Tokens', '## Selected blocks', '## Avoid']) assert.ok(brief.includes(heading))
      if (recipeId) assert.ok(brief.includes('## Layout: Agent console'))
      for (const slug of selection) assert.ok(brief.includes(items.find(i => i.slug === slug).ai), slug)
      return core
    }
    let positive = 0
    for (const { slug } of items) positive += Number(await verify([slug]))
    assert.equal(positive, 54)
    assert.equal(items.length - positive, 57)
    assert.equal(await verify(['context-meter', 'huddle'], true, 'agent-console'), false)
    assert.equal(await verify(['price-flow'], true), false)
    assert.equal(await verify(['prompt-box', 'tool-approval'], true), true)
    assert.equal(await verify(['huddle', 'prompt-box', 'huddle'], true), true)
    assert.equal((await call(s, 'export_design_context', { slugs: ['huddle'], requiresCore: false })).isError, true)
  } finally { await s.close() }
})

test('validate_design_spec rejects empty pages on both transports', async () => {
  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const validate = async (spec, malformed = false) => {
      const args = { spec }
      const web = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'validate_design_spec', arguments: args } })
      assert.equal(web.error, undefined)
      const replies = [await call(s, 'validate_design_spec', args), web.result]
      for (const reply of replies) {
        if (malformed) { assert.equal(reply.isError, true); assert.match(body(reply), /TactoSpec v1 schema/); continue }
        assert.ok(reply && !reply.isError)
      }
      if (malformed) return
      const [first, second] = replies.map((reply) => JSON.parse(body(reply)))
      assert.deepEqual(first, second)
      assert.ok(!Object.hasOwn(first, 'files'))
      return first
    }
    const compiled = await call(s, 'compile_design_spec', { prompt: 'Fixture', archetype: 'landing' })
    assert.ok(compiled && !compiled.isError)
    const base = JSON.parse(body(compiled)).spec
    assert.equal((await validate(base)).valid, true)

    const two = structuredClone(base)
    two.pages = [...two.pages, { ...structuredClone(base.pages[0]), id: 'about', path: '/about' }]
    const twoVerdict = await validate(two)
    assert.equal(twoVerdict.valid, false)
    assert.ok(twoVerdict.issues.some((i) => i.code === 'SPEC_MULTI_PAGE' && i.severity === 'error'))

    const empty = { ...base, pages: [] }
    const missing = structuredClone(base)
    delete missing.pages
    const verdict = await validate(empty)
    assert.equal(verdict.valid, false)
    assert.deepEqual(verdict.issues.map(({ severity, code }) => [severity, code]), [['error', 'SPEC_NO_PAGES']])
    assert.equal(verdict.summary.errors, 1)
    assert.deepEqual(await validate(missing), verdict)

    for (const pages of [null, {}, '']) await validate({ ...base, pages }, true)
  } finally { await s.close() }
})

test('MCP scaffolds build from the advertised registry bundles', async (t) => {
  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const http = async (args) => {
      const reply = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'compile_design_spec', arguments: args } })
      assert.equal(reply.error, undefined)
      return reply.result
    }
    assert.equal(Object.hasOwn(JSON.parse(body(await http({ prompt: 'Build a sample', includeFiles: false }))), 'files'), false)
    for (const archetype of ['dashboard', 'agent-console', 'landing', 'storefront']) {
      await t.test(archetype, async () => {
        const args = { prompt: 'Build a sample', archetype, includeFiles: true }
        const responses = [await call(s, 'compile_design_spec', args), await http(args)]
        const [stdio, web] = responses.map((reply) => {
          assert.ok(reply && !reply.isError)
          const out = JSON.parse(body(reply))
          assert.equal(out.spec.archetype, archetype)
          assert.equal(out.validation.valid, true)
          assert.deepEqual(Object.keys(out.files), ['src/App.tsx', 'src/tokens.css', 'tacto.spec.json', 'tacto.dna.json', 'AGENTS.md'])
          return out
        })
        assert.equal(web.files['src/App.tsx'], stdio.files['src/App.tsx'])
        assert.deepEqual(advertisedSlugs(web), advertisedSlugs(stdio))
        await checkConsumer(stdio, archetype)
      })
    }
  } finally { await s.close() }
})

test('http endpoint serves the new compiler and audit tools', async () => {
  const tools = (await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools
  assert.equal(tools.length, 9)
  const compiled = JSON.parse((await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'compile_design_spec', arguments: { prompt: 'Tienda de zapatos con pago', includeFiles: true } } })).result.content[0].text)
  assert.equal(compiled.spec.archetype, 'storefront')
  assert.equal(compiled.validation.valid, true)
  assert.ok(compiled.files['src/App.tsx'].includes('<h1>'))
  const bad = structuredClone(compiled.spec)
  bad.pages[0].sections[0].blocks = ['no-existe']
  const verdict = JSON.parse((await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'validate_design_spec', arguments: { spec: bad } } })).result.content[0].text)
  assert.ok(verdict.issues.some((i) => i.code === 'UNKNOWN_BLOCK'))
  const audit = JSON.parse((await rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'audit_existing_css', arguments: FLAWED } })).result.content[0].text)
  assert.ok(['PURPLE_GRADIENT_SLOP', 'NON_SEMANTIC_CLICK', 'UNSAFE_HTML_SINK', 'MISSING_REDUCED_MOTION'].every((c) => audit.findings.some((f) => f.code === c)))
})

let engineServer
let engineUrl
before(async () => {
  engineServer = createServer(engine)
  await new Promise((resolve) => engineServer.listen(0, '127.0.0.1', resolve))
  engineUrl = `http://127.0.0.1:${engineServer.address().port}/api/engine`
})
after(() => new Promise((resolve) => engineServer.close(resolve)))

const ask = (payload, headers = {}, raw) => fetch(engineUrl, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `192.0.2.${++ipCounter}`, ...headers }, body: raw ?? JSON.stringify(payload) })

test('engine endpoint exposes capabilities without secrets', async () => {
  const saved = process.env.TACTO_AI_API_KEY
  delete process.env.TACTO_AI_API_KEY
  try {
    const res = await ask({ action: 'capabilities' })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const body = await res.json()
    assert.equal(body.providerConfigured, false)
    assert.equal(body.models.length, 5)
    assert.deepEqual(Object.keys(body.plans), ['community', 'creator', 'pro', 'studio'])
    assert.deepEqual(body.deterministicEndpoints, ['compile-spec', 'route-and-estimate', '/api/mcp'])
    process.env.TACTO_AI_API_KEY = 'test-secret-key'
    const configured = await (await ask({ action: 'capabilities' })).text()
    assert.ok(configured.includes('"providerConfigured":true'))
    assert.ok(!configured.includes('test-secret-key'))
    assert.equal((await ask({ action: 'generate', prompt: 'x' })).status, 501)
  } finally {
    if (saved === undefined) delete process.env.TACTO_AI_API_KEY
    else process.env.TACTO_AI_API_KEY = saved
  }
})

test('engine endpoint routes, estimates, compiles and refuses to fake generation', async () => {
  const saved = process.env.TACTO_AI_API_KEY
  delete process.env.TACTO_AI_API_KEY
  try {
    const routed = await (await ask({ action: 'route-and-estimate', task: { kind: 'component-customize' } })).json()
    assert.equal(routed.model.id, 'gemini-2.5-flash-lite')
    assert.ok(routed.estimatedCostUsd > 0 && routed.estimatedCostUsd < 0.01)
    assert.ok(routed.economics.worstCase.grossProfitUsd < routed.economics.expected.grossProfitUsd)
    const local = await (await ask({ action: 'route-and-estimate', task: { kind: 'deterministic-check' } })).json()
    assert.deepEqual([local.model, local.estimatedCostUsd], [null, 0])
    // The answer must be internally consistent: a model is only recommended when its own estimated
    // cost at the caller's usage fits the budget cap, and estimatedCostUsd never exceeds it.
    const heavy = await (await ask({ action: 'route-and-estimate', task: { kind: 'component-customize', maxCostPerCallUsd: 0.01 }, usage: { outputTokens: 30000 } })).json()
    assert.ok(heavy.model === null ? heavy.estimatedCostUsd === 0 : heavy.estimatedCostUsd <= 0.01, `inconsistente: ${JSON.stringify({ model: heavy.model?.id, estimatedCostUsd: heavy.estimatedCostUsd })}`)
    assert.equal((await ask({ action: 'route-and-estimate', task: { kind: 'magia' } })).status, 400)
    assert.equal((await ask({ action: 'route-and-estimate', task: { kind: 'layout-draft' }, usage: { outputTokens: -1 } })).status, 400)
    const compiled = await (await ask({ action: 'compile-spec', prompt: 'Un agente de IA para revisar código', skin: 'lima' })).json()
    assert.equal(compiled.costUsd, 0)
    assert.equal(compiled.spec.archetype, 'agent-console')
    assert.equal(compiled.spec.dna.skin, 'lima')
    assert.equal(compiled.validation.valid, true)
    assert.equal((await ask({ action: 'compile-spec' })).status, 400)
    assert.equal((await ask({ action: 'compile-spec', prompt: 'x', archetype: 'blog' })).status, 400)
    const generate = await ask({ action: 'generate', prompt: 'x' })
    assert.equal(generate.status, 503)
    const refusal = await generate.json()
    assert.equal(refusal.status, 'unconfigured')
    assert.match(refusal.message, /TACTO_AI_API_KEY/)
    assert.equal((await ask({ action: 'borrar' })).status, 400)
  } finally {
    if (saved !== undefined) process.env.TACTO_AI_API_KEY = saved
  }
})

test('transport guard treats an unreadable stream as malformed JSON, not oversized input', async () => {
  const headers = {}
  let body = ''
  const res = { statusCode: 0, setHeader(k, v) { headers[k.toLowerCase()] = v }, end(s) { body = s } }
  const req = {
    method: 'POST',
    headers: { 'x-forwarded-for': '192.0.2.252', 'content-type': 'application/json' },
    socket: {},
    [Symbol.asyncIterator]() { return { async next() { throw new Error('stream reset before parsing') } } },
  }
  await engine(req, res)
  assert.equal(res.statusCode, 400)
  assert.match(body, /Parse error: invalid JSON/)
})

test('engine endpoint applies the same transport guards', async () => {
  assert.equal((await fetch(engineUrl)).status, 405)
  assert.equal((await fetch(engineUrl, { method: 'OPTIONS' })).status, 204)
  assert.equal((await ask({ action: 'capabilities' }, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await ask({ action: 'capabilities' }, { origin: 'https://bali-six-ebon.vercel.app' })).status, 200)
  assert.equal((await ask({ action: 'capabilities' }, { origin: 'http://localhost:5173' })).status, 200)
  assert.equal((await ask(null, {}, '{roto')).status, 400)
  assert.equal((await ask(null, {}, '[]')).status, 400)
  assert.equal((await ask(null, {}, JSON.stringify({ action: 'capabilities', pad: 'x'.repeat(40000) }))).status, 413)
  const headers = { 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.250' }
  let last
  for (let i = 0; i < 61; i++) last = await fetch(engineUrl, { method: 'POST', headers, body: JSON.stringify({ action: 'capabilities' }) })
  assert.equal(last.status, 429)
  assert.ok(Number(last.headers.get('retry-after')) >= 1)
})

test('engine and mcp endpoints accept a pre-parsed body like Vercel provides', async () => {
  const run = async (fn, body) => {
    const out = { headers: {} }
    const res = { setHeader: (k, v) => { out.headers[k.toLowerCase()] = v }, end: (text) => { out.text = text } }
    await fn({ method: 'POST', headers: { 'x-forwarded-for': '192.0.2.251', 'content-type': 'application/json' }, body, socket: {} }, res)
    return { status: res.statusCode, ...out }
  }
  const viaEngine = await run(engine, { action: 'compile-spec', prompt: 'Una tienda' })
  assert.equal(viaEngine.status, 200)
  assert.equal(JSON.parse(viaEngine.text).spec.archetype, 'storefront')
  const viaMcp = await run(handler, { jsonrpc: '2.0', id: 9, method: 'ping' })
  assert.equal(viaMcp.status, 200)
  assert.deepEqual(JSON.parse(viaMcp.text).result, {})
  assert.equal((await run(engine, JSON.stringify({ action: 'capabilities' }))).status, 200)
})

test('both endpoints reject simple-request CSRF and prototype pollution', async () => {
  const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
  for (const [name, send] of [['mcp', (headers, raw) => post(null, headers, raw)], ['engine', (headers, raw) => ask(null, headers, raw)]]) {
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'text/plain;charset=UTF-8', '']) assert.equal((await send({ 'content-type': type }, ping)).status, 415, `${name} ${type}`)
    assert.notEqual((await send({ 'content-type': 'Application/JSON; charset=utf-8' }, ping)).status, 415, name)
    for (const body of ['{"__proto__":{"polluted":true}}', '{"params":{"constructor":{}}}', '{"a":[{"b":{"prototype":1}}]}', '{"action":"capabilities","__proto__":null}']) {
      const res = await send({}, body)
      assert.equal(res.status, 400, `${name} ${body}`)
      assert.match((await res.text()), /Disallowed keys in JSON body\./)
    }
    const res = await send({}, ping)
    assert.equal(({}).polluted, undefined)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin')
    const rejected = await send({ 'content-type': 'text/plain' }, ping)
    assert.equal(rejected.headers.get('x-content-type-options'), 'nosniff')
  }
  const options = await fetch(url, { method: 'OPTIONS' })
  assert.equal(options.headers.get('x-frame-options'), 'DENY')
  assert.equal(hasForbiddenKeys(JSON.parse('{"a":{"__proto__":{}}}')), true)
  assert.equal(hasForbiddenKeys({ a: [1, { b: 'constructor' }] }), false)
})

test('both endpoints reject JSON nesting bombs and node floods', async () => {
  let deep = { a: 1 }
  for (let i = 0; i < 20; i++) deep = { n: deep }
  const flood = { items: Array.from({ length: 8200 }, () => '') }
  const keys = Object.fromEntries(Array.from({ length: 8100 }, (_, i) => [`k${i}`, i]))
  for (const [name, send] of [['mcp', post], ['engine', ask]]) {
    for (const payload of [deep, flood]) assert.equal((await send(null, {}, JSON.stringify(payload))).status, 400, name)
  }
  assert.equal(inspectPayload({ a: [1, 2, { b: 3 }] }).ok, true)
  assert.equal(inspectPayload(deep).reason, 'depth')
  assert.equal(inspectPayload(flood).reason, 'nodes')
  assert.equal(inspectPayload(keys).reason, 'nodes')
  assert.equal(inspectPayload(JSON.parse('{"x":{"__proto__":{}}}')).reason, 'keys')
  // A valid spec-sized payload (well over the old 250-node ceiling) must pass.
  const specLike = { action: 'validate_design_spec', spec: { pages: [{ sections: Array.from({ length: 30 }, (_, i) => ({ id: `s-${i}`, kind: 'component-grid', blocks: ['prompt-box', 'context-meter'] })) }] } }
  assert.equal(inspectPayload(specLike).ok, true)
})

test('the rate limiter keeps bounded memory and reports its headroom', () => {
  let t = 0
  const limiter = createLimiter({ limit: 3, windowMs: 60_000, maxBuckets: 8, now: () => t })
  for (let i = 0; i < 60; i++) { t += 1; limiter(`ip-${i}`); assert.ok(limiter.size() <= 8) }
  assert.equal(limiter.size(), 8)
  const first = limiter('same')
  assert.deepEqual([first.ok, first.remaining, first.limit], [true, 2, 3])
  limiter('same'); limiter('same')
  const blocked = limiter('same')
  assert.equal(blocked.ok, false)
  assert.equal(blocked.remaining, 0)
  assert.ok(blocked.retryAfter >= 1)
})

test('MCP validates and echoes MCP-Protocol-Version and exposes rate-limit headers', async () => {
  const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
  const bad = await post(null, { 'mcp-protocol-version': 'latest' }, ping)
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).error.code, -32600)
  const invalidVersions = ['2024-01-01', '2026-99-99', '2025-13-40']
  for (const invalid of invalidVersions) {
    const rejected = await post(null, { 'mcp-protocol-version': invalid }, ping)
    assert.equal(rejected.status, 400, `unsupported protocol version ${invalid} must be rejected`)
  }
  const mid = await post(null, { 'mcp-protocol-version': '2025-06-18' }, ping)
  assert.equal(mid.status, 200)
  assert.equal(mid.headers.get('mcp-protocol-version'), '2025-06-18')
  const ok = await post(null, { 'mcp-protocol-version': '2025-03-26' }, ping)
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('mcp-protocol-version'), '2025-03-26')
  assert.ok(Number(ok.headers.get('x-ratelimit-limit')) > 0)
  assert.ok(Number(ok.headers.get('x-ratelimit-remaining')) >= 0)
  const none = await post({ jsonrpc: '2.0', id: 2, method: 'ping' })
  assert.equal(none.headers.get('mcp-protocol-version'), '2025-03-26')
  const preflight = await fetch(url, { method: 'OPTIONS', headers: { origin: 'http://127.0.0.1:1', 'access-control-request-method': 'POST' } })
  assert.match(preflight.headers.get('access-control-expose-headers') ?? '', /MCP-Protocol-Version/)
})

test('hostile prompts never become raw markup in the compiled files', async () => {
  const prompt = '<script>alert(1)</script> `${1+1}` "comillas" </h1>'
  const res = await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'compile_design_spec', arguments: { prompt, name: '<img src=x onerror=alert(1)>', includeFiles: true } } })
  const payload = JSON.parse((await res.json()).result.content[0].text)
  for (const [file, content] of Object.entries(payload.files)) {
    if (file === 'tacto.spec.json' || file === 'tacto.dna.json') continue
    assert.doesNotMatch(content, /<script|<\/script|<img src=x/i, file)
  }
  assert.doesNotMatch(payload.files['src/App.tsx'], /\$\{1\+1\}\s*[^"\\]*<\//)
  for (const file of ['tacto.spec.json', 'tacto.dna.json', 'src/App.tsx', 'AGENTS.md']) {
    assert.doesNotMatch(payload.files[file], /<script|<\/script/i, file)
  }
})

test('the API never logs, and only the explicit cloud session boundary may set cookies', () => {
  for (const file of readdirSync(new URL('../api/', import.meta.url)).filter((f) => f.endsWith('.mjs'))) {
    const code = readFileSync(new URL(`../api/${file}`, import.meta.url), 'utf8')
    assert.doesNotMatch(code, /console\.(log|info|warn|error|debug)/, file)
    if (file !== 'cloud.mjs' && file !== '_cloud.mjs') assert.doesNotMatch(code, /set-cookie/i, file)
  }
})

test('tacto-mcp stdio bin supports --help and rejects a missing --origin value', () => {
  const help = spawnSync(process.execPath, ['scripts/mcp-server.mjs', '--help'], { cwd: root, encoding: 'utf8', timeout: 5000 })
  assert.equal(help.status, 0)
  assert.match(help.stdout, /Tacto Connect/)
  assert.equal(help.stderr, '')
  const missing = spawnSync(process.execPath, ['scripts/mcp-server.mjs', '--origin'], { cwd: root, encoding: 'utf8', timeout: 5000 })
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /Missing value for --origin/)
})

test('tacto CLI handles discovery, dry-run install, tokens, skill installation, and rejects bad input', () => {
  const run = (args) => spawnSync(process.execPath, ['bin/tacto.mjs', ...args], { cwd: root, encoding: 'utf8' })
  const version = run(['--version'])
  assert.equal(version.status, 0)
  assert.equal(version.stdout.trim(), '2.1.0')
  assert.match(run(['--help']).stdout, /tacto mcp/)

  const listed = JSON.parse(run(['list', '--json']).stdout)
  assert.equal(listed.total, 111)
  const found = JSON.parse(run(['search', 'prompt', '--json']).stdout)
  assert.ok(found.results.some((r) => r.slug === 'prompt-box'))
  const info = JSON.parse(run(['info', 'prompt-box', '--json']).stdout)
  assert.equal(info.slug, 'prompt-box')
  assert.match(info.install, /\/r\/prompt-box\.json$/)

  const dry = run(['add', 'prompt-box', 'tool-approval', '--dry-run'])
  assert.equal(dry.status, 0)
  assert.match(dry.stdout.trim(), /^npx shadcn@latest add https:\/\/.+\/r\/prompt-box\.json https:\/\/.+\/r\/tool-approval\.json$/)
  assert.notEqual(run(['add', '../etc/passwd', '--dry-run']).status, 0)
  assert.notEqual(run(['add', 'prompt-box', '--origin', 'javascript:alert(1)', '--dry-run']).status, 0)
  const typo = run(['add', 'prompt-box', '--dryrun'])
  assert.notEqual(typo.status, 0, 'unknown flags must be rejected before mutating a project')
  assert.match(typo.stderr, /Unknown option "--dryrun"/)
  assert.notEqual(run(['list', '--bogus']).status, 0)
  assert.notEqual(run(['search', 'prompt', '-x']).status, 0)
  const jsonTypo = run(['list', '--bogus', '--json'])
  assert.notEqual(jsonTypo.status, 0)
  assert.match(JSON.parse(jsonTypo.stderr).error, /Unknown option/)

  const css = run(['dna', 'cobalto', '--format', 'css'])
  assert.equal(css.status, 0)
  assert.match(css.stdout, /--accent: #2f5bff/)

  const printed = run(['skill', '--target', 'print'])
  assert.equal(printed.status, 0)
  assert.match(printed.stdout, /^---\nname: tacto\n/)

  const dir = mkdtempSync(join(tmpdir(), 'tacto-cli-'))
  try {
    assert.equal(run(['skill', '--target', 'agents', '--dir', dir]).status, 0)
    const installed = join(dir, '.agents/skills/tacto/SKILL.md')
    assert.match(readFileSync(installed, 'utf8'), /^---\nname: tacto\n/)
    writeFileSync(installed, '# custom\n', 'utf8')
    assert.notEqual(run(['skill', '--target', 'agents', '--dir', dir]).status, 0)
    assert.equal(readFileSync(installed, 'utf8'), '# custom\n')
    assert.equal(run(['skill', '--target', 'agents', '--dir', dir, '--force']).status, 0)
    assert.match(readFileSync(installed, 'utf8'), /^---\nname: tacto\n/)
    assert.equal(run(['skill', '--target', 'cursor', '--dir', dir]).status, 0)
    assert.match(readFileSync(join(dir, '.cursor/rules/tacto.mdc'), 'utf8'), /alwaysApply: false/)
    const fresh = join(dir, 'fresh-workspace')
    assert.equal(run(['skill', '--target', 'agents', '--dir', fresh]).status, 0)
    assert.match(readFileSync(join(fresh, '.agents/skills/tacto/SKILL.md'), 'utf8'), /^---\nname: tacto\n/)
    assert.notEqual(run(['skill', '--dir']).status, 0)
    const outside = mkdtempSync(join(tmpdir(), 'tacto-outside-'))
    try {
      let linked = false
      try { symlinkSync(outside, join(dir, '.claude'), 'junction'); linked = true } catch { /* symlink unavailable */ }
      if (linked) assert.notEqual(run(['skill', '--target', 'claude', '--dir', dir]).status, 0)
      const danglingTarget = join(outside, 'escaped-skill.md')
      const danglingPath = join(dir, '.agents/skills/tacto/SKILL.md')
      rmSync(danglingPath, { force: true })
      let dangling = false
      try { symlinkSync(danglingTarget, danglingPath); dangling = true } catch { /* symlink unavailable */ }
      if (dangling) {
        assert.notEqual(run(['skill', '--target', 'agents', '--dir', dir]).status, 0, 'dangling /skill symlink must be rejected')
        assert.notEqual(run(['skill', '--target', 'agents', '--dir', dir, '--force']).status, 0, 'dangling symlink must be rejected even with --force')
        assert.equal(existsSync(danglingTarget), false, 'skill installer must not create files through a dangling symlink')
      }
    } finally {
      rmSync(outside, { recursive: true, force: true })
    }
    writeFileSync(join(dir, 'bad.tsx'), 'export const X = () => <div dangerouslySetInnerHTML={{ __html: a }} />', 'utf8')
    assert.equal(run(['audit', dir]).status, 1)
    assert.equal(run(['audit', dir, '--json']).status, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('tacto CLI exposes layout recipes and recipe installs', () => {
  const run = (args) => spawnSync(process.execPath, ['bin/tacto.mjs', ...args], { cwd: root, encoding: 'utf8' })
  const list = JSON.parse(run(['recipes', '--json']).stdout)
  assert.equal(list.total, 5)
  assert.ok(list.recipes.some((r) => r.id === 'agent-console' && r.recommendedBlocks.length >= 4))
  const recipe = JSON.parse(run(['recipe', 'agent-console', '--json']).stdout)
  assert.equal(recipe.id, 'agent-console')
  assert.equal(recipe.blocks.length, recipe.recommendedBlocks.length)
  assert.ok(recipe.blocks.every((b) => b.name && b.category && b.description))
  assert.match(recipe.install, /^npx shadcn@latest add https?:\/\/.+\/r\/[a-z0-9-]+\.json/)
  for (const slug of recipe.recommendedBlocks) assert.ok(recipe.install.includes(`/r/${slug}.json`), slug)
  const human = run(['recipe', 'agent-console'])
  assert.equal(human.status, 0, human.stderr)
  assert.match(human.stdout, /Composition rules:/)
  assert.match(human.stdout, /Install: npx shadcn@latest add /)
  const dry = run(['add', '--recipe', 'agent-console', '--dry-run'])
  assert.equal(dry.status, 0, dry.stderr)
  assert.equal(dry.stdout.trim(), recipe.install)
  const mixed = run(['add', 'prompt-box', '--recipe', 'agent-console', '--dry-run'])
  assert.equal(mixed.status, 0, mixed.stderr)
  for (const slug of recipe.recommendedBlocks) assert.ok(mixed.stdout.includes(`/r/${slug}.json`), slug)
  assert.equal(mixed.stdout.split('/r/prompt-box.json').length - 1, 1, 'duplicate blocks collapse to one URL')
  assert.notEqual(run(['recipe', 'missing-recipe']).status, 0)
  assert.notEqual(run(['add', '--recipe', '../x', '--dry-run']).status, 0)
  assert.notEqual(run(['add', '--recipe', 'missing-recipe', '--dry-run']).status, 0)
  assert.match(run(['recipes']).stdout, /5 recipes/)
})

test('tacto list --origin filters by catalog origin and errors honor --json', () => {
  const run = (args) => spawnSync(process.execPath, ['bin/tacto.mjs', ...args], { cwd: root, encoding: 'utf8' })
  const all = JSON.parse(run(['list', '--json']).stdout)
  const tactoOnly = JSON.parse(run(['list', '--origin', 'tacto', '--json']).stdout)
  assert.ok(tactoOnly.total < all.total, 'origin filter must narrow the list')
  assert.ok(tactoOnly.items.length > 0 && tactoOnly.items.every((item) => item.origin === 'Tacto'), 'every listed item is Tacto origin')
  assert.equal(JSON.parse(run(['list', '--origin', 'bencho', '--json']).stdout).items.every((item) => item.origin === 'Bencho'), true)
  const badInfo = run(['info', 'no-existe-123', '--json'])
  assert.notEqual(badInfo.status, 0)
  const parsed = JSON.parse(badInfo.stderr)
  assert.match(parsed.error, /Unknown block/)
})


test('flagship membership is shared across catalog, CLI and MCP without ranking drift', async () => {
  const catalog = JSON.parse(readFileSync(join(root, 'public/r/catalog.json'), 'utf8'))
  const flagged = catalog.items.filter((i) => i.flagship).map((i) => i.slug)
  assert.equal(flagged.length, 33, 'exactly the 33 homepage picks carry the flag')
  for (const slug of ['prompt-box', 'stacked-bars', 'wallet-card', 'lens-zoom', 'border-beam']) {
    assert.ok(flagged.includes(slug), `${slug} flagship across origins`)
  }
  assert.ok(!flagged.includes('stream-text'), 'non-showcase blocks stay unflagged')

  const run = (args) => spawnSync(process.execPath, ['bin/tacto.mjs', ...args], { cwd: root, encoding: 'utf8' })
  const cliList = JSON.parse(run(['list', '--flagship', '--json']).stdout)
  assert.equal(cliList.total, 33)
  assert.deepEqual(cliList.items.map((i) => i.slug).toSorted(), flagged.toSorted())

  const s = startStdio()
  try {
    await s.send('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
    s.notify('notifications/initialized')
    const mcpList = JSON.parse(body(await call(s, 'search_components', { flagshipOnly: true, limit: 50 })))
    assert.equal(mcpList.total, 33)
    assert.deepEqual(mcpList.results.map((r) => r.slug).toSorted(), flagged.toSorted())
    const empty = JSON.parse(body(await call(s, 'search_components', { limit: 50 })))
    assert.deepEqual(empty.results.map((r) => r.slug), catalog.items.slice(0, 50).map((i) => i.slug), 'empty query keeps catalog order: no flagship bonus reorders ties')
  } finally {
    s.kill()
  }

  const slider = JSON.parse(run(['search', 'slider', '--json']).stdout)
  assert.deepEqual(slider.results.map((r) => r.slug), ['elastic-slider', 'range-slider', 'wake-slider'], 'flagship status never reorders plain search')
})

test('tacto mcp origin controls stdio install URLs', () => {
  const messages = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_component', arguments: { slug: 'prompt-box', includeCode: false } } },
  ]
  const stdin = `${messages.map((m) => JSON.stringify(m)).join('\n')}\n`
  const cleanEnv = () => {
    const env = { ...process.env }
    delete env.TACTO_ORIGIN
    return env
  }
  const runMcp = (args, env = cleanEnv()) => {
    const child = spawnSync(process.execPath, ['bin/tacto.mjs', 'mcp', ...args], { cwd: root, input: stdin, encoding: 'utf8', timeout: 20000, env })
    assert.ifError(child.error)
    return child
  }
  const session = (child) => {
    assert.equal(child.status, 0, child.stderr)
    assert.equal(child.stderr, '')
    const responses = child.stdout.trim().split('\n').map((line) => JSON.parse(line))
    assert.deepEqual(responses.map((r) => r.id), [1, 2])
    assert.ok(responses.every((r) => r.jsonrpc === '2.0' && r.result && !r.error))
    return JSON.parse(responses[1].result.content[0].text)
  }
  const expectOrigin = (component, origin) => {
    assert.equal(component.install, `npx shadcn@latest add ${origin}/r/prompt-box.json`)
    assert.equal(component.registryUrl, `${origin}/r/prompt-box.json`)
    assert.equal(component.pageUrl, `${origin}/b/prompt-box`)
  }

  const flagWins = session(runMcp(['--origin', 'https://flag.example.test'], { ...cleanEnv(), TACTO_ORIGIN: 'https://env.example.test' }))
  expectOrigin(flagWins, 'https://flag.example.test')
  expectOrigin(session(runMcp(['--origin=https://flag.example.test/'])), 'https://flag.example.test')
  expectOrigin(session(runMcp(['--origin', 'http://127.0.0.1:4899'])), 'http://127.0.0.1:4899')
  expectOrigin(session(runMcp([], { ...cleanEnv(), TACTO_ORIGIN: 'https://env.example.test' })), 'https://env.example.test')
  expectOrigin(session(runMcp([])), 'https://bali-six-ebon.vercel.app')

  for (const [label, args] of [
    ['missing value', ['--origin']],
    ['empty value', ['--origin=']],
    ['non-http scheme', ['--origin', 'javascript:alert(1)']],
    ['origin with path', ['--origin', 'https://example.test/path']],
    ['invalid port', ['--origin', 'https://example.test:99999']],
  ]) {
    const child = runMcp(args)
    assert.notEqual(child.status, 0, label)
    assert.equal(child.stdout, '', label)
    const lines = child.stderr.split('\n').filter(Boolean)
    assert.equal(lines.length, 1, `${label}: ${child.stderr}`)
    assert.ok(lines[0].startsWith('tacto: '), lines[0])
  }
})

const auditFixtures = () => {
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'tacto-audit-')))
  const clean = join(parent, 'clean')
  const bad = join(parent, 'bad project')
  mkdirSync(clean)
  mkdirSync(bad)
  writeFileSync(join(clean, 'ok.css'), '.a { color: var(--ink) }\n', 'utf8')
  writeFileSync(join(bad, 'Image.tsx'), 'export const Image = () => <img src="local.png" />\n', 'utf8')
  return { parent, clean, bad }
}

const expectCleanFailure = (res, json) => {
  assert.equal(res.error, undefined)
  assert.equal(res.signal, null)
  assert.equal(res.status, 1)
  assert.equal(res.stdout, '')
  const lines = res.stderr.split('\n').filter(Boolean)
  assert.equal(lines.length, 1)
  if (json) {
    const parsed = JSON.parse(lines[0])
    assert.deepEqual(Object.keys(parsed), ['error'])
    assert.ok(parsed.error.length > 0)
    return parsed.error
  }
  assert.ok(lines[0].startsWith('tacto: '), lines[0])
  return lines[0].slice(7)
}

test('tacto audit selects exactly one directory', () => {
  const { parent, clean, bad } = auditFixtures()
  try {
    const run = (...args) => spawnSync(process.execPath, [join(root, 'bin/tacto.mjs'), 'audit', ...args], { cwd: clean, encoding: 'utf8' })
    const here = run('--json')
    assert.equal(here.error, undefined)
    assert.equal(here.signal, null)
    assert.equal(here.status, 0)
    assert.equal(here.stderr, '')
    const local = JSON.parse(here.stdout)
    assert.equal(local.dir, clean)
    assert.equal(local.filesScanned, 1)
    assert.equal(local.summary.errors, 0)

    const variants = [run('../bad project', '--skin', 'cobalto', '--json'), run('--dir', '../bad project', '--skin', 'cobalto', '--json'), run(`--dir=${bad}`, '--skin', 'cobalto', '--json')]
    const reports = variants.map((res) => {
      assert.equal(res.error, undefined)
      assert.equal(res.signal, null)
      assert.equal(res.status, 1)
      assert.equal(res.stderr, '')
      return JSON.parse(res.stdout)
    })
    for (const report of reports) {
      assert.deepEqual(report, reports[0])
      assert.equal(report.dir, bad)
      assert.equal(report.skin, 'cobalto')
      assert.equal(report.filesScanned, 1)
      assert.ok(report.findings.some((f) => f.code === 'MISSING_IMG_ALT' && f.path === 'Image.tsx'))
    }
    const text = run('--dir', '../bad project', '--skin', 'cobalto')
    assert.equal(text.error, undefined)
    assert.equal(text.signal, null)
    assert.equal(text.stderr, '')
    assert.equal(text.status, 1)
    assert.match(text.stdout, /Tacto audit \(cobalto\): 1 files, \d+ errors?, \d+ warnings?/)
    assert.match(text.stdout, /MISSING_IMG_ALT \(Image\.tsx(?::\d+)?\)/)

    const cross = spawnSync(process.execPath, [join(root, 'bin/tacto.mjs'), 'audit', '--dir', clean, '--json'], { cwd: bad, encoding: 'utf8' })
    assert.equal(cross.error, undefined)
    assert.equal(cross.signal, null)
    assert.equal(cross.status, 0)
    assert.equal(cross.stderr, '')
    assert.equal(JSON.parse(cross.stdout).dir, clean)
    assert.equal(JSON.parse(cross.stdout).summary.errors, 0)

  } finally {
    rmSync(parent, { recursive: true, force: true })
  }
})

test('tacto audit reports invocation failures without a report', () => {
  const { parent, clean } = auditFixtures()
  try {
    const run = (...args) => spawnSync(process.execPath, [join(root, 'bin/tacto.mjs'), 'audit', ...args], { cwd: clean, encoding: 'utf8' })
    const cases = [
      [[join(parent, 'missing-project')], /missing-project/],
      [[join(clean, 'ok.css')], /not a directory/i],
      [['--skin', 'neon'], /Unknown preset/],
      ...[['a', 'b'], ['a', '--dir', 'b'], ['--dir', 'b', 'a'], ['--dir', 'a', '--dir', 'b'], ['--dir=a', '--dir', 'b'], ['--dir', 'a', '--dir=b']].map((argv) => [argv, /only one audit directory/]),
      ...[[''], ['   '], ['--dir', ''], ['--dir', ' '], ['--dir'], ['--dir=']].map((argv) => [argv, /Missing audit directory|Missing value for --dir/]),
    ]
    for (const [argv, pattern] of cases) {
      const message = expectCleanFailure(run(...argv), false)
      assert.equal(expectCleanFailure(run(...argv, '--json'), true), message)
      assert.match(message, pattern)
      assert.doesNotMatch(message, /\n\s+at /)
      assert.doesNotMatch(message, /Node\.js v/)
    }
  } finally {
    rmSync(parent, { recursive: true, force: true })
  }
})
