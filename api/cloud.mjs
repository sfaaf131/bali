import { runCloudAction, CloudError } from './_cloud.mjs'
import { createRateLimiter, guardPost, send } from './_guard.mjs'

export { createRateLimiter }
const limiter = createRateLimiter()
const errorBody = (_code, message) => ({ error: message })

export default async function handler(req, res) {
  const guarded = await guardPost(req, res, { limiter, errorBody })
  if (!guarded) return
  try {
    const [status, payload, cookies = []] = await runCloudAction(guarded.body, { req })
    if (cookies.length) res.setHeader('Set-Cookie', cookies)
    return send(res, status, { ...guarded.json, ...guarded.cors }, JSON.stringify(payload))
  } catch (error) {
    if (error instanceof CloudError) {
      if (error.cookies?.length) res.setHeader('Set-Cookie', error.cookies)
      const payload = { error: error.message, ...(error.code ? { code: error.code } : {}) }
      return send(res, error.status, { ...guarded.json, ...guarded.cors }, JSON.stringify(payload))
    }
    return send(res, 500, { ...guarded.json, ...guarded.cors }, JSON.stringify({ error: 'Internal server error.' }))
  }
}
