// Frontera del proveedor de pagos. Stripe y los pagos en vivo están diferidos hasta una aprobación expresa de la persona propietaria.
import { PLAN_HYPOTHESES } from './billing.ts'
import type { PlanId } from './billing.ts'

export type SubscriptionStatus = 'none' | 'trialing' | 'active' | 'past_due' | 'canceled'
export type PlanEntitlements = {
  planId: PlanId
  openSourceFeatures: string[]
  cloudFeatures: string[]
  monthlyCredits: number
  dailyCreditCap: number
  maxRequestBudgetUsd: number
}
export type BillingCustomer = { id: string; email: string; planId: PlanId; status: SubscriptionStatus }
export type BillingWebhookEvent = { id: string; type: 'checkout.session.completed' | 'invoice.paid' | 'customer.subscription.updated' | 'customer.subscription.deleted'; customerId: string; planId?: PlanId; status?: SubscriptionStatus }
export type DeferredResult = { ok: false; status: 'deferred'; message: string }
export type BillingProvider = {
  createCheckoutSession(customer: { email: string; planId: PlanId }): Promise<{ ok: true; url: string } | DeferredResult>
  createPortalSession(customerId: string): Promise<{ ok: true; url: string } | DeferredResult>
  handleWebhook(rawBody: string, signature: string): Promise<{ ok: true; event: BillingWebhookEvent } | DeferredResult>
}

const OPEN_SOURCE = ['121 bloques MIT', 'Tacto Create local', 'Tacto Lab', 'Tacto DNA', 'Tacto Vision', 'Tacto Upgrade', 'Servidor MCP de solo lectura']
const CLOUD: Record<PlanId, string[]> = {
  community: [],
  creator: ['Inferencia gestionada', 'Sincronización de proyectos'],
  pro: ['Inferencia gestionada', 'Sincronización de proyectos', 'Auditoría visual alojada'],
  studio: ['Inferencia gestionada', 'Sincronización de proyectos', 'Auditoría visual alojada', 'Espacios de equipo'],
}

export function entitlementsForPlan(planId: PlanId): PlanEntitlements {
  const plan = PLAN_HYPOTHESES[planId]
  if (!plan) throw new Error(`Plan desconocido: ${String(planId)}`)
  return { planId, openSourceFeatures: [...OPEN_SOURCE], cloudFeatures: [...CLOUD[planId]], monthlyCredits: plan.monthlyCredits, dailyCreditCap: plan.dailyCreditCap, maxRequestBudgetUsd: plan.maxRequestBudgetUsd }
}

const deferred = (): DeferredResult => ({ ok: false, status: 'deferred', message: 'Stripe y pagos en vivo están diferidos hasta aprobación explícita del propietario.' })

export const DEFERRED_BILLING_PROVIDER: BillingProvider = {
  createCheckoutSession: async () => deferred(),
  createPortalSession: async () => deferred(),
  handleWebhook: async () => deferred(),
}
