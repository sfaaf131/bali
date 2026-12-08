// Tacto Connect por stdio: un objeto JSON-RPC por línea. Nada más se escribe en stdout.
import { createInterface } from 'node:readline'
import { handleMcpMessage } from './mcp-core.mjs'

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`)
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })
let queue = Promise.resolve()

lines.on('line', (line) => {
  if (!line.trim()) return
  queue = queue.then(async () => {
    let message
    try { message = JSON.parse(line) } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Error de análisis: JSON no válido.' } })
      return
    }
    const response = await handleMcpMessage(message, { origin: process.env.TACTO_ORIGIN })
    if (response) send(response)
  })
})
lines.on('close', () => { queue.then(() => process.exit(0)) })
