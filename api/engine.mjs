// Tacto HTTP engine endpoint (POST only): deterministic spec compilation and cost routing. No mocked LLM output.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { MODEL_CATALOG, REFERENCE_USAGE, estimateCostUsd, selectModel } from '../scripts/ai-engine-runtime.mjs'
import { PLAN_HYPOTHESES, simulateUnitEconomics } from '../scripts/billing-runtime.mjs'
import { compileIntentToSpec, validateSpec } from '../scripts/compiler-runtime.mjs'
import { createRateLimiter, guardPost, send } from './_guard.mjs'

export { createRateLimiter }
const limiter = createRateLimiter()
const SKINS = ['tacto', 'cobalto', 'bosque', 'chicle', 'lima']
const KINDS = ['deterministic-check', 'component-customize', 'layout-draft', 'visual-critique', 'complex-architecture']
const ARCHETYPES = ['dashboard', 'agent-console', 'landing', 'storefront']
const errorBody = (_code, message) => ({ error: message })

class BadRequest extends Error {}
const bad = (message) => { throw new BadRequest(message) }
const optional = (body, key, { max = 200, values } = {}) => {
  const v = body[key]
  if (v === undefined) return undefined
  if (typeof v !== 'string' || v.length > max) bad(`"${key}" must be a string up to ${max} characters.`)
  if (values && !values.includes(v)) bad(`"${key}" must be one of: ${values.join(', ')}.`)
  return v
}
let catalogSlugs
const slugs = () => (catalogSlugs ??= new Set(JSON.parse(readFileSync(fileURLToPath(new URL('../public/r/catalog.json', import.meta.url)), 'utf8')).items.map((i) => i.slug)))
const number = (v, label, fallback, min = 0, max = 1e9) => {
  if (v === undefined) return fallback
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) bad(`"${label}" must be a number between ${min} and ${max}.`)
  return v
}

function run(body) {
  switch (body.action) {
    case 'capabilities':
      return [200, { providerConfigured: Boolean(process.env.TACTO_AI_API_KEY), models: MODEL_CATALOG, plans: PLAN_HYPOTHESES, deterministicEndpoints: ['compile-spec', 'route-and-estimate', '/api/mcp'] }]
    case 'route-and-estimate': {
      const task = body.task
      if (task === null || typeof task !== 'object' || Array.isArray(task) || !KINDS.includes(task.kind)) bad(`"task.kind" must be one of: ${KINDS.join(', ')}.`)
      const clean = { kind: task.kind, requiresVision: task.requiresVision === true, allowFrontier: task.allowFrontier === true, maxCostPerCallUsd: task.maxCostPerCallUsd === undefined ? undefined : number(task.maxCostPerCallUsd, 'task.maxCostPerCallUsd', 0, 0, 100) }
      const u = body.usage ?? {}
      if (typeof u !== 'object' || Array.isArray(u)) bad('"usage" must be an object.')
      const usage = { inputTokens: number(u.inputTokens, 'usage.inputTokens', REFERENCE_USAGE.inputTokens, 0, 1e7), cachedInputTokens: number(u.cachedInputTokens, 'usage.cachedInputTokens', REFERENCE_USAGE.cachedInputTokens, 0, 1e7), outputTokens: number(u.outputTokens, 'usage.outputTokens', REFERENCE_USAGE.outputTokens, 0, 1e7) }
      const model = selectModel(clean, usage)
      const planId = optional(body, 'planId', { values: Object.keys(PLAN_HYPOTHESES) }) ?? 'creator'
      const economics = simulateUnitEconomics({
        planId, avgGenerationsPerMonth: number(body.avgGenerationsPerMonth, 'avgGenerationsPerMonth', 100, 0, 1e6), avgRepairsPerGen: number(body.avgRepairsPerGen, 'avgRepairsPerGen', 1, 0, 10),
        frontierEscalationRate: number(body.frontierEscalationRate, 'frontierEscalationRate', 0.1, 0, 1), modelId: model?.id ?? 'gemini-2.5-flash-lite', frontierModelId: 'gemini-4-neon', fixedInfraPerUserUsd: number(body.fixedInfraPerUserUsd, 'fixedInfraPerUserUsd', 0.5, 0, 1000),
      })
      return [200, { model, estimatedCostUsd: model ? estimateCostUsd(model.id, usage) : 0, usage, economics }]
    }
    case 'compile-spec': {
      if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 600) bad('"prompt" is required and may be up to 600 characters.')
      const spec = compileIntentToSpec({ prompt: body.prompt, name: optional(body, 'name', { max: 80 }), archetype: optional(body, 'archetype', { values: ARCHETYPES }), skin: optional(body, 'skin', { values: SKINS }), mode: optional(body, 'mode', { values: ['light', 'dark', 'claro', 'oscuro'] }) })
      return [200, { costUsd: 0, spec, validation: validateSpec(spec, slugs()) }]
    }
    case 'generate':
      if (!process.env.TACTO_AI_API_KEY) return [503, { status: 'unconfigured', message: 'Managed LLM generation requires TACTO_AI_API_KEY on the server. Use deterministic compile-spec ($0) or connect your coding agent via /api/mcp.' }]
      return [501, { status: 'not-implemented', message: 'A provider key is configured, but the provider adapter is not implemented in this release.' }]
    default:
      return bad('Unknown action. Use: capabilities, route-and-estimate, compile-spec, or generate.')
  }
}

export default async function handler(req, res) {
  const guarded = await guardPost(req, res, { limiter, errorBody })
  if (!guarded) return
  try {
    const [status, payload] = run(guarded.body)
    return send(res, status, { ...guarded.json, ...guarded.cors }, JSON.stringify(payload))
  } catch (error) {
    if (error instanceof BadRequest) return send(res, 400, { ...guarded.json, ...guarded.cors }, JSON.stringify({ error: error.message }))
    return send(res, 500, { ...guarded.json, ...guarded.cors }, JSON.stringify({ error: 'Internal server error.' }))
  }
}
