# Stripe Activation Checklist (Deferred)

Stripe and live payments are **not active**. This checklist documents what is required if the repository owner explicitly approves enabling billing. Until then, `src/platform/billing-provider.ts` returns `status: 'deferred'` for all billing operations.

## Before starting
- [ ] Explicit owner approval and review of terms, tax, and invoicing obligations.
- [ ] Verified Stripe account tested end-to-end in test mode before production rollout.

## Products & pricing
- [ ] One Stripe Product per paid plan in `PLAN_HYPOTHESES` (`creator`, `pro`, `studio`). The `community` plan is free. Keep price IDs, entitlement copy, and SQL plan constraints synchronized.
- [ ] Store Price IDs strictly in server configuration, never in client bundles.

## Server checkout session
- [ ] Server endpoint creating Checkout sessions for the chosen plan and returning only the redirect URL.
- [ ] Validate plan and email server-side; never trust client-supplied prices.
- [ ] Restrict success and cancel URLs to the allowed origin list.

## Webhooks
- [ ] Endpoint reading raw request bytes and verifying the Stripe HMAC signature with `STRIPE_WEBHOOK_SECRET` before processing.
- [ ] Use the existing `tacto_stripe_events` table keyed by Stripe event ID for strict idempotency.
- [ ] Handle `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, and `customer.subscription.deleted`.
- [ ] Update `tacto_subscriptions` and credits through the idempotent SQL ledger functions in `supabase/migrations/20261215000000_tacto_cloud.sql`; keep the in-memory `billing.ts` model as the domain test oracle.

## Account deletion
- [ ] Before enabling paid plans, reconcile self-service account deletion with Stripe: cancel active subscriptions server-side and define customer-retention/delete behavior so a deleted Tacto account cannot continue incurring charges.

## Billing portal, tax & rollback
- [ ] Server-created Billing Portal session for plan changes, payment updates, and cancellations.
- [ ] Configure tax calculation and compliant invoicing.
- [ ] Keep `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` server-only (see `.env.example`).
- [ ] Feature flag allowing immediate rollback to `DEFERRED_BILLING_PROVIDER` without a redeploy.
