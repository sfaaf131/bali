// Tacto Connect por stdio: un objeto JSON-RPC por línea. Nada más se escribe en stdout.
import { createInterface } from 'node:readline'
import { handleMcpMessage } from './mcp-core.mjs'
import { MAX_BODY, inspectPayload } from '../api/_guard.mjs'

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`)
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })
let queue = Promise.resolve()

lines.on('line', (line) => {
  if (!line.trim()) return
  queue = queue.then(async () => {
    if (Buffer.byteLength(line, 'utf8') > MAX_BODY) {
      send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'El mensaje supera los 32 KB.' } })
      return
    }
    let message
    try { message = JSON.parse(line) } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Error de análisis: JSON no válido.' } })
      return
    }
    if (message === null || typeof message !== 'object' || Array.isArray(message) || !inspectPayload(message).ok) {
      const id = message && typeof message === 'object' && !Array.isArray(message) && (typeof message.id === 'string' || typeof message.id === 'number') ? message.id : null
      send({ jsonrpc: '2.0', id, error: { code: -32600, message: 'Claves no permitidas o estructura excesiva en el mensaje JSON.' } })
      return
    }
    const response = await handleMcpMessage(message, { origin: process.env.TACTO_ORIGIN })
    if (response) send(response)
  })
})
lines.on('close', () => { queue.then(() => process.exit(0)) })
