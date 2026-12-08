// Generado por scripts/build-registry.mjs a partir de src/platform/ai-engine.ts. No lo edites.
// Motor de IA de Tacto, independiente del proveedor. Módulo puro: sin globales del navegador, sin claves y sin respuestas simuladas.

                                                                    
                                                           
                         
            
                  
                  
                        
                   
                       
                                 
                 
 

// Precios en USD por millón de tokens, tal como se indicaron para diciembre de 2026. Revísalos en la página de cada proveedor antes de depender de ellos.
export const MODEL_CATALOG              = [
  { id: 'gemini-2.5-flash-lite', provider: 'Google', inputUsd: 0.1, cachedInputUsd: 0.01, outputUsd: 0.4, contextTokens: 1_000_000, capabilities: ['coding', 'vision', 'json', 'cache'], tier: 'economy' },
  { id: 'deepseek-v4-flash', provider: 'DeepSeek', inputUsd: 0.3, cachedInputUsd: 0.006, outputUsd: 1.2, contextTokens: 1_000_000, capabilities: ['coding', 'vision', 'json', 'cache'], tier: 'economy' },
  { id: 'qwen3-coder-flash', provider: 'Alibaba Qwen', inputUsd: 0.3, cachedInputUsd: 0.03, outputUsd: 1.5, contextTokens: 1_000_000, capabilities: ['coding', 'json', 'cache'], tier: 'economy' },
  { id: 'gemini-3.1-flash-lite', provider: 'Google', inputUsd: 0.25, cachedInputUsd: 0.025, outputUsd: 1.5, contextTokens: 1_000_000, capabilities: ['coding', 'vision', 'json', 'cache'], tier: 'balanced' },
  { id: 'gemini-4-neon', provider: 'Google', inputUsd: 3, cachedInputUsd: 0.15, outputUsd: 15, contextTokens: 1_000_000, capabilities: ['coding', 'vision', 'json', 'cache'], tier: 'frontier' },
]

                                                                                             

// Una pantalla compacta: 1 000 tokens nuevos, 3 000 de contexto en caché (identidad y componentes) y 2 500 de salida.
export const REFERENCE_USAGE        = { inputTokens: 1000, cachedInputTokens: 3000, outputTokens: 2500 }

export function estimateCostUsd(modelId        , usage       )         {
  const model = MODEL_CATALOG.find((m) => m.id === modelId)
  if (!model) throw new Error(`Modelo desconocido: ${modelId}`)
  const tokens = [usage.inputTokens, usage.cachedInputTokens ?? 0, usage.outputTokens]
  if (tokens.some((n) => !Number.isFinite(n) || n < 0)) throw new Error('Los tokens deben ser números no negativos.')
  const [input, cached, output] = tokens
  return (input * model.inputUsd + cached * model.cachedInputUsd + output * model.outputUsd) / 1_000_000
}

                                                                                                                                  
                                                                                                                    

export function selectModel(task      )                   {
  if (task.kind === 'deterministic-check') return null
  const needsVision = task.requiresVision === true || task.kind === 'visual-critique'
  const limit = task.maxCostPerCallUsd
  const capable = MODEL_CATALOG.filter((m) => m.capabilities.includes('coding') && (!needsVision || m.capabilities.includes('vision')) && (limit === undefined || estimateCostUsd(m.id, REFERENCE_USAGE) <= limit))
  const byCost = (a           , b           ) => estimateCostUsd(a.id, REFERENCE_USAGE) - estimateCostUsd(b.id, REFERENCE_USAGE)
  if (task.kind === 'complex-architecture') {
    if (task.allowFrontier === true) { const frontier = capable.filter((m) => m.tier === 'frontier').sort(byCost)[0]; if (frontier) return frontier }
    return capable.filter((m) => m.tier === 'balanced').sort(byCost)[0] ?? capable.filter((m) => m.tier === 'economy').sort(byCost)[0] ?? null
  }
  return capable.filter((m) => m.tier !== 'frontier').sort(byCost)[0] ?? null
}

                                                              
                                                            
                                                                                                       
                                                                                                                                                   

export async function runBoundedRepairLoop                         (options   
                    
                                          
                                                                                                             
                        
                       
 )                              {
  const { initialArtifact, inspect, repair, maxIterations = 2, maxBudgetUsd = 0.05 } = options
  let artifact = initialArtifact
  let inspection = await inspect(artifact)
  if (inspection.errors === 0) return { status: 'passed', iterations: 0, spentUsd: 0, artifact, finalInspection: inspection }
  if (typeof repair !== 'function') return { status: 'unconfigured', iterations: 0, spentUsd: 0, artifact, finalInspection: inspection }
  let spent = 0
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    if (spent >= maxBudgetUsd) return { status: 'budget-exceeded', iterations: iteration - 1, spentUsd: spent, artifact, finalInspection: inspection }
    const step = await repair(artifact, inspection, maxBudgetUsd - spent)
    spent += Number.isFinite(step.costUsd) && step.costUsd > 0 ? step.costUsd : 0
    artifact = step.artifact
    const next = await inspect(artifact)
    if (next.errors === 0) return { status: 'passed', iterations: iteration, spentUsd: spent, artifact, finalInspection: next }
    if (next.errors >= inspection.errors) return { status: 'stalled', iterations: iteration, spentUsd: spent, artifact, finalInspection: next }
    inspection = next
    if (spent >= maxBudgetUsd) return { status: 'budget-exceeded', iterations: iteration, spentUsd: spent, artifact, finalInspection: inspection }
  }
  return { status: 'max-iterations', iterations: maxIterations, spentUsd: spent, artifact, finalInspection: inspection }
}
