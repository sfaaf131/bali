// Estructuras de facturación y medición de Tacto. Son modelado de arquitectura y economía:
// no hay ningún procesador de pagos activo sin autorización expresa de la persona propietaria del proyecto.
import { REFERENCE_USAGE, estimateCostUsd } from './ai-engine.ts'

export type PlanId = 'community' | 'creator' | 'pro' | 'studio'
export type Plan = { id: PlanId; name: string; priceUsd: number; monthlyCredits: number; dailyCreditCap: number; maxRequestBudgetUsd: number }

// Hipótesis de planes: 1 crédito equivale a una generación compacta (un borrador y hasta dos reparaciones acotadas).
export const PLAN_HYPOTHESES: Record<PlanId, Plan> = {
  community: { id: 'community', name: 'Comunidad', priceUsd: 0, monthlyCredits: 25, dailyCreditCap: 5, maxRequestBudgetUsd: 0.02 },
  creator: { id: 'creator', name: 'Creador', priceUsd: 12, monthlyCredits: 300, dailyCreditCap: 40, maxRequestBudgetUsd: 0.05 },
  pro: { id: 'pro', name: 'Pro', priceUsd: 24, monthlyCredits: 900, dailyCreditCap: 120, maxRequestBudgetUsd: 0.1 },
  studio: { id: 'studio', name: 'Estudio', priceUsd: 49, monthlyCredits: 2500, dailyCreditCap: 300, maxRequestBudgetUsd: 0.25 },
}

export type Receipt = { idempotencyKey: string; userId: string; credits: number; actualProviderCostUsd: number; modelId: string; balanceAfter: number; refunded: boolean }
export type ChargeRequest = { idempotencyKey: string; userId: string; credits: number; actualProviderCostUsd: number; modelId: string }
export type ChargeResult = { ok: true; receipt: Receipt; replayed: boolean } | { ok: false; reason: 'insufficient-credits' | 'global-cap-reached' | 'invalid-request' }
export type RefundResult = { ok: true; receipt: Receipt; alreadyRefunded: boolean } | { ok: false; reason: 'unknown-receipt' }

export function createCreditLedger(options: { initialCredits: number; globalSpendingCapUsd: number }) {
  const balances = new Map<string, number>()
  const receipts = new Map<string, Receipt>()
  let globalSpend = 0
  const balanceOf = (userId: string) => balances.get(userId) ?? options.initialCredits
  const copy = (r: Receipt): Receipt => ({ ...r })

  return {
    charge(req: ChargeRequest): ChargeResult {
      const original = receipts.get(req.idempotencyKey)
      if (original) return { ok: true, receipt: copy(original), replayed: true }
      const valid = typeof req.idempotencyKey === 'string' && req.idempotencyKey.length > 0 && typeof req.userId === 'string' && req.userId.length > 0 && Number.isFinite(req.credits) && req.credits > 0 && Number.isFinite(req.actualProviderCostUsd) && req.actualProviderCostUsd >= 0
      if (!valid) return { ok: false, reason: 'invalid-request' }
      if (balanceOf(req.userId) < req.credits) return { ok: false, reason: 'insufficient-credits' }
      if (globalSpend + req.actualProviderCostUsd > options.globalSpendingCapUsd) return { ok: false, reason: 'global-cap-reached' }
      const balanceAfter = balanceOf(req.userId) - req.credits
      balances.set(req.userId, balanceAfter)
      globalSpend += req.actualProviderCostUsd
      const receipt: Receipt = { idempotencyKey: req.idempotencyKey, userId: req.userId, credits: req.credits, actualProviderCostUsd: req.actualProviderCostUsd, modelId: req.modelId, balanceAfter, refunded: false }
      receipts.set(req.idempotencyKey, receipt)
      return { ok: true, receipt: copy(receipt), replayed: false }
    },
    // El reembolso devuelve los créditos; el gasto con el proveedor ya ocurrió y se sigue contando contra el tope global.
    refund(req: { idempotencyKey: string }): RefundResult {
      const receipt = receipts.get(req.idempotencyKey)
      if (!receipt) return { ok: false, reason: 'unknown-receipt' }
      if (receipt.refunded) return { ok: true, receipt: copy(receipt), alreadyRefunded: true }
      receipt.refunded = true
      const balance = balanceOf(receipt.userId) + receipt.credits
      balances.set(receipt.userId, balance)
      receipt.balanceAfter = balance
      return { ok: true, receipt: copy(receipt), alreadyRefunded: false }
    },
    getAccountSummary(userId: string) {
      const mine = [...receipts.values()].filter((r) => r.userId === userId && !r.refunded)
      return { userId, creditsRemaining: balanceOf(userId), creditsSpent: mine.reduce((n, r) => n + r.credits, 0), charges: mine.length, providerCostUsd: mine.reduce((n, r) => n + r.actualProviderCostUsd, 0) }
    },
    getGlobalSpendUsd: () => globalSpend,
  }
}

export type EconomicsInput = { planId: PlanId; avgGenerationsPerMonth: number; avgRepairsPerGen: number; frontierEscalationRate: number; modelId: string; frontierModelId: string; fixedInfraPerUserUsd: number }
export type EconomicsScenario = { generations: number; repairsPerGen: number; frontierRate: number; inferenceCostUsd: number; paymentFeeUsd: number; fixedInfraUsd: number; revenueUsd: number; grossProfitUsd: number; grossMarginPct: number | null }

const MAX_REPAIRS = 2
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const nonNegative = (v: number, label: string) => { if (!Number.isFinite(v) || v < 0) throw new Error(`${label} debe ser un número no negativo.`); return v }

export function simulateUnitEconomics(input: EconomicsInput) {
  const plan = PLAN_HYPOTHESES[input.planId]
  if (!plan) throw new Error(`Plan desconocido: ${String(input.planId)}`)
  const cheap = estimateCostUsd(input.modelId, REFERENCE_USAGE)
  const frontier = estimateCostUsd(input.frontierModelId, REFERENCE_USAGE)
  const fixed = nonNegative(input.fixedInfraPerUserUsd, 'fixedInfraPerUserUsd')
  const fee = plan.priceUsd > 0 ? plan.priceUsd * 0.029 + 0.3 : 0
  const scenario = (generations: number, repairsPerGen: number, frontierRate: number): EconomicsScenario => {
    const rate = clamp(frontierRate, 0, 1)
    const inferenceCostUsd = generations * (1 + repairsPerGen) * ((1 - rate) * cheap + rate * frontier)
    const grossProfitUsd = plan.priceUsd - inferenceCostUsd - fee - fixed
    return { generations, repairsPerGen, frontierRate: rate, inferenceCostUsd, paymentFeeUsd: fee, fixedInfraUsd: fixed, revenueUsd: plan.priceUsd, grossProfitUsd, grossMarginPct: plan.priceUsd > 0 ? (grossProfitUsd / plan.priceUsd) * 100 : null }
  }
  const expected = scenario(nonNegative(input.avgGenerationsPerMonth, 'avgGenerationsPerMonth'), nonNegative(input.avgRepairsPerGen, 'avgRepairsPerGen'), nonNegative(input.frontierEscalationRate, 'frontierEscalationRate'))
  return {
    plan, costPerCallUsd: { economy: cheap, frontier },
    expected,
    heavyUser: scenario(plan.monthlyCredits, MAX_REPAIRS, input.frontierEscalationRate),
    worstCase: scenario(plan.monthlyCredits, MAX_REPAIRS, 1),
  }
}
