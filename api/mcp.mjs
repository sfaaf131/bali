// Tacto Connect over HTTP (Streamable HTTP, POST only): Vercel serverless function.
import { SUPPORTED_VERSIONS, handleMcpMessage } from '../scripts/mcp-core.mjs'
import { createRateLimiter, guardPost, send } from './_guard.mjs'

export { createRateLimiter }
const limiter = createRateLimiter()
const errorBody = (code, message) => ({ jsonrpc: '2.0', id: null, error: { code, message } })

export default async function handler(req, res) {
  const guarded = await guardPost(req, res, { limiter, errorBody })
  if (!guarded) return
  const rawVersion = req.headers['mcp-protocol-version']
  const version = rawVersion === undefined ? undefined : String(rawVersion)
  if (version !== undefined && !SUPPORTED_VERSIONS.includes(version)) return send(res, 400, { ...guarded.json, ...guarded.cors }, JSON.stringify(errorBody(-32600, 'Unsupported or invalid MCP-Protocol-Version header.')))
  const response = await handleMcpMessage(guarded.body, { origin: process.env.TACTO_ORIGIN })
  const protocol = { 'MCP-Protocol-Version': String(response?.result?.protocolVersion ?? version ?? '2025-03-26') }
  if (response === null) return send(res, 202, { ...guarded.cors, ...protocol, 'Cache-Control': 'no-store' }, '')
  return send(res, 200, { ...guarded.json, ...guarded.cors, ...protocol }, JSON.stringify(response))
}
