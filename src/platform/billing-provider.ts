// Payment provider boundary. Stripe and live billing are disabled by default until explicitly configured.
import { PLAN_HYPOTHESES } from './billing.ts'
import type { PlanId } from './billing.ts'

export type SubscriptionStatus = 'none' | 'incomplete' | 'incomplete_expired' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'paused'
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

const OPEN_SOURCE = ['111 MIT blocks', 'Tacto DNA', 'Tacto Vision', 'Tacto Upgrade', 'Read-only MCP server']
const CLOUD: Record<PlanId, string[]> = {
  community: [],
  creator: ['Managed inference', 'Project sync'],
  pro: ['Managed inference', 'Project sync', 'Hosted visual QA'],
  studio: ['Managed inference', 'Project sync', 'Hosted visual QA', 'Team workspaces'],
}

export function entitlementsForPlan(planId: PlanId): PlanEntitlements {
  const plan = PLAN_HYPOTHESES[planId]
  if (!plan) throw new Error(`Unknown plan: ${String(planId)}`)
  return { planId, openSourceFeatures: [...OPEN_SOURCE], cloudFeatures: [...CLOUD[planId]], monthlyCredits: plan.monthlyCredits, dailyCreditCap: plan.dailyCreditCap, maxRequestBudgetUsd: plan.maxRequestBudgetUsd }
}

const deferred = (): DeferredResult => ({ ok: false, status: 'deferred', message: 'Stripe and live payments are disabled until billing is explicitly enabled.' })

export const DEFERRED_BILLING_PROVIDER: BillingProvider = {
  createCheckoutSession: async () => deferred(),
  createPortalSession: async () => deferred(),
  handleWebhook: async () => deferred(),
}
