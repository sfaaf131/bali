# Stripe Activation Checklist (Deferred)

Stripe and live payments are **not active**. This checklist documents what is required if the repository owner explicitly approves enabling billing. Until then, `src/platform/billing-provider.ts` returns `status: 'deferred'` for all billing operations.

## Before starting
- [ ] Explicit owner approval and review of terms, tax, and invoicing obligations.
- [ ] Verified Stripe account tested end-to-end in test mode before production rollout.

## Products & pricing
- [ ] One Stripe Product per paid plan in `PLAN_HYPOTHESES` (`creator`, `pro`, `studio`). The `community` plan is free.
- [ ] Store Price IDs strictly in server configuration, never in client bundles.

## Server checkout session
- [ ] Server endpoint creating Checkout sessions for the chosen plan and returning only the redirect URL.
- [ ] Validate plan and email server-side; never trust client-supplied prices.
- [ ] Restrict success and cancel URLs to the allowed origin list.

## Webhooks
- [ ] Endpoint reading raw request bytes and verifying the Stripe HMAC signature with `STRIPE_WEBHOOK_SECRET` before processing.
- [ ] Event table keyed by Stripe event ID for strict idempotency.
- [ ] Handle `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, and `customer.subscription.deleted`.
- [ ] Update subscription state and credits via the idempotent ledger in `billing.ts`.

## Billing portal, tax & rollback
- [ ] Server-created Billing Portal session for plan changes, payment updates, and cancellations.
- [ ] Configure tax calculation and compliant invoicing.
- [ ] Keep `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` server-only (see `.env.example`).
- [ ] Feature flag allowing immediate rollback to `DEFERRED_BILLING_PROVIDER` without a redeploy.
