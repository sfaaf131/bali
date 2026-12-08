// Tacto Connect por HTTP (Streamable HTTP, solo POST): función de Vercel.
import { handleMcpMessage } from '../scripts/mcp-core.mjs'
import { createRateLimiter, guardPost, send } from './_guard.mjs'

export { createRateLimiter }
const limiter = createRateLimiter()
const errorBody = (code, message) => ({ jsonrpc: '2.0', id: null, error: { code, message } })

export default async function handler(req, res) {
  const guarded = await guardPost(req, res, { limiter, errorBody })
  if (!guarded) return
  const response = await handleMcpMessage(guarded.body, { origin: process.env.TACTO_ORIGIN })
  if (response === null) return send(res, 202, { ...guarded.cors, 'Cache-Control': 'no-store' }, '')
  return send(res, 200, { ...guarded.json, ...guarded.cors }, JSON.stringify(response))
}
