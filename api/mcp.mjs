// Tacto Connect over HTTP (Streamable HTTP, POST only): Vercel serverless function.
import { handleMcpMessage } from '../scripts/mcp-core.mjs'
import { createRateLimiter, guardPost, send } from './_guard.mjs'

export { createRateLimiter }
const limiter = createRateLimiter()
const errorBody = (code, message) => ({ jsonrpc: '2.0', id: null, error: { code, message } })

export default async function handler(req, res) {
  const guarded = await guardPost(req, res, { limiter, errorBody })
  if (!guarded) return
  const version = req.headers['mcp-protocol-version']
  if (version !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(version))) return send(res, 400, { ...guarded.json, ...guarded.cors }, JSON.stringify(errorBody(-32600, 'Invalid MCP-Protocol-Version header.')))
  const response = await handleMcpMessage(guarded.body, { origin: process.env.TACTO_ORIGIN })
  const protocol = { 'MCP-Protocol-Version': String(response?.result?.protocolVersion ?? version ?? '2025-11-25') }
  if (response === null) return send(res, 202, { ...guarded.cors, ...protocol, 'Cache-Control': 'no-store' }, '')
  return send(res, 200, { ...guarded.json, ...guarded.cors, ...protocol }, JSON.stringify(response))
}
