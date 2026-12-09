// Motor de Tacto por HTTP (solo POST): compilación determinista y enrutado de costes. Sin respuestas simuladas de LLM.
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
  if (typeof v !== 'string' || v.length > max) bad(`«${key}» debe ser una cadena de hasta ${max} caracteres.`)
  if (values && !values.includes(v)) bad(`«${key}» debe ser uno de: ${values.join(', ')}.`)
  return v
}
let catalogSlugs
const slugs = () => (catalogSlugs ??= new Set(JSON.parse(readFileSync(fileURLToPath(new URL('../public/r/catalog.json', import.meta.url)), 'utf8')).items.map((i) => i.slug)))
const number = (v, label, fallback, min = 0, max = 1e9) => {
  if (v === undefined) return fallback
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) bad(`«${label}» debe ser un número entre ${min} y ${max}.`)
  return v
}

function run(body) {
  switch (body.action) {
    case 'capabilities':
      return [200, { providerConfigured: Boolean(process.env.TACTO_AI_API_KEY), models: MODEL_CATALOG, plans: PLAN_HYPOTHESES, deterministicEndpoints: ['compile-spec', 'route-and-estimate', '/api/mcp'] }]
    case 'route-and-estimate': {
      const task = body.task
      if (task === null || typeof task !== 'object' || Array.isArray(task) || !KINDS.includes(task.kind)) bad(`«task.kind» debe ser uno de: ${KINDS.join(', ')}.`)
      const clean = { kind: task.kind, requiresVision: task.requiresVision === true, allowFrontier: task.allowFrontier === true, maxCostPerCallUsd: task.maxCostPerCallUsd === undefined ? undefined : number(task.maxCostPerCallUsd, 'task.maxCostPerCallUsd', 0, 0, 100) }
      const u = body.usage ?? {}
      if (typeof u !== 'object' || Array.isArray(u)) bad('«usage» debe ser un objeto.')
      const usage = { inputTokens: number(u.inputTokens, 'usage.inputTokens', REFERENCE_USAGE.inputTokens, 0, 1e7), cachedInputTokens: number(u.cachedInputTokens, 'usage.cachedInputTokens', REFERENCE_USAGE.cachedInputTokens, 0, 1e7), outputTokens: number(u.outputTokens, 'usage.outputTokens', REFERENCE_USAGE.outputTokens, 0, 1e7) }
      const model = selectModel(clean)
      const planId = optional(body, 'planId', { values: Object.keys(PLAN_HYPOTHESES) }) ?? 'creator'
      const economics = simulateUnitEconomics({
        planId, avgGenerationsPerMonth: number(body.avgGenerationsPerMonth, 'avgGenerationsPerMonth', 100, 0, 1e6), avgRepairsPerGen: number(body.avgRepairsPerGen, 'avgRepairsPerGen', 1, 0, 10),
        frontierEscalationRate: number(body.frontierEscalationRate, 'frontierEscalationRate', 0.1, 0, 1), modelId: model?.id ?? 'gemini-2.5-flash-lite', frontierModelId: 'gemini-4-neon', fixedInfraPerUserUsd: number(body.fixedInfraPerUserUsd, 'fixedInfraPerUserUsd', 0.5, 0, 1000),
      })
      return [200, { model, estimatedCostUsd: model ? estimateCostUsd(model.id, usage) : 0, usage, economics }]
    }
    case 'compile-spec': {
      if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 600) bad('«prompt» es obligatorio y admite hasta 600 caracteres.')
      const spec = compileIntentToSpec({ prompt: body.prompt, name: optional(body, 'name', { max: 80 }), archetype: optional(body, 'archetype', { values: ARCHETYPES }), skin: optional(body, 'skin', { values: SKINS }), mode: optional(body, 'mode', { values: ['claro', 'oscuro'] }) })
      return [200, { costUsd: 0, spec, validation: validateSpec(spec, slugs()) }]
    }
    case 'generate':
      if (!process.env.TACTO_AI_API_KEY) return [503, { status: 'unconfigured', message: 'La generación gestionada con LLM requiere TACTO_AI_API_KEY en el servidor. Usa compile-spec determinístico ($0) o conecta tu asistente vía /api/mcp.' }]
      return [501, { status: 'not-implemented', message: 'Hay una clave configurada, pero el adaptador del proveedor aún no está implementado en esta versión.' }]
    default:
      return bad(`Acción desconocida. Usa: capabilities, route-and-estimate, compile-spec o generate.`)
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
    return send(res, 500, { ...guarded.json, ...guarded.cors }, JSON.stringify({ error: 'Error interno del servidor.' }))
  }
}
