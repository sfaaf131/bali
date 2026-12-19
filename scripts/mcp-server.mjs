#!/usr/bin/env node
// Tacto Connect over stdio: one JSON-RPC object per line. Nothing else is written to stdout.
import { createInterface } from 'node:readline'
import { handleMcpMessage } from './mcp-core.mjs'
import { MAX_BODY, inspectPayload } from '../api/_guard.mjs'

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`)
const argv = process.argv.slice(2)
if (argv.includes('--help') || argv.includes('-h')) {
  process.stdout.write('Tacto Connect — read-only MCP server over stdio\n\nUsage: tacto-mcp [--origin <url>]\n')
  process.exit(0)
}
const originIndex = argv.indexOf('--origin')
const originArg = originIndex >= 0 ? argv[originIndex + 1] : undefined
if (originIndex >= 0 && (!originArg || originArg.startsWith('--'))) {
  process.stderr.write('Missing value for --origin.\n')
  process.exit(1)
}
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })
let queue = Promise.resolve()

lines.on('line', (line) => {
  if (!line.trim()) return
  queue = queue.then(async () => {
    if (Buffer.byteLength(line, 'utf8') > MAX_BODY) {
      send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Message exceeds 32 KB limit.' } })
      return
    }
    let message
    try { message = JSON.parse(line) } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON.' } })
      return
    }
    if (message === null || typeof message !== 'object' || Array.isArray(message) || !inspectPayload(message).ok) {
      const id = message && typeof message === 'object' && !Array.isArray(message) && (typeof message.id === 'string' || typeof message.id === 'number') ? message.id : null
      send({ jsonrpc: '2.0', id, error: { code: -32600, message: 'Disallowed keys or excessive structure in JSON message.' } })
      return
    }
    const response = await handleMcpMessage(message, { origin: originArg ?? process.env.TACTO_ORIGIN })
    if (response) send(response)
  })
})
lines.on('close', () => { queue.then(() => process.exit(0)) })
