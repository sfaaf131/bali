# Tacto Cloud (optional Supabase layer)

Tacto Cloud is an optional, feature-flagged account layer. The public catalog, registry, MCP server, deterministic compiler, CLI, and local tooling do **not** require it and continue to work without accounts.

The browser never talks directly to Supabase. It talks only to the same-origin `/api/cloud` serverless endpoint; that endpoint talks to Supabase Auth and Postgres. This preserves the deployed browser CSP (`connect-src 'self'`) and keeps the Supabase secret key off the client.

`/cloud` is deliberately indexable as a public feature landing/sign-in surface and therefore appears in the sitemap. Private specs and account data are never server-rendered or exposed without an authenticated cookie session.

## Current feature slice

Implemented now:

- Email/password sign-up and sign-in through Supabase Auth.
- PKCE S256 email-confirmation exchange.
- Refresh-token rotation through first-party `HttpOnly`, `SameSite=Strict` cookies.
- Private saved design specs with Postgres row-level security and optimistic revision concurrency.
- Self-service account deletion with current-password re-authentication. Deleting the Auth user cascades owned specs, subscriptions, credit account rows, and receipts.
- Credit ledger primitives with strict idempotency keys, daily/monthly balances, refunds, and a non-refundable global provider-spend cap.
- Read-only billing status and plan entitlements. Stripe checkout, customer portal, webhooks, live payments, and managed LLM generation remain inactive.

Not implemented yet:

- Stripe checkout, portal, or webhook processing.
- OAuth providers, password reset, teams/workspaces, or shared specs.
- The LLM provider adapter for `/api/engine generate`; generation still returns `501` even if a provider key exists.
- Metering enforcement around managed generation. The SQL ledger is ready, but no generation path charges it yet.

## Environment variables

Set these only in the serverless deployment environment. Never expose the secret key to the browser or commit it.

| Variable | Required when enabled | Purpose |
| --- | --- | --- |
| `TACTO_CLOUD_ENABLED` | yes | Must be exactly `true`; any other value disables cloud actions. |
| `SUPABASE_URL` | yes | Project URL such as `https://project-ref.supabase.co`. |
| `SUPABASE_PUBLISHABLE_KEY` | yes | New publishable key (`sb_publishable_...`). Legacy `SUPABASE_ANON_KEY` is accepted as a fallback. |
| `SUPABASE_SECRET_KEY` | yes | New secret key (`sb_secret_...`). Legacy `SUPABASE_SERVICE_ROLE_KEY` is accepted as a fallback. Server-only. |
| `TACTO_ORIGIN` | yes | Public application origin used in confirmation redirect URLs. |
| `TACTO_CLOUD_GLOBAL_SPEND_CAP_USD` | no | Global provider-spend cap passed to the SQL ledger; defaults to `100`. |

If `TACTO_CLOUD_ENABLED` is absent or the keys are incomplete, `status` still answers publicly and all other cloud actions fail closed with `503`.

When `TACTO_ORIGIN` is a custom domain rather than the default production Vercel origin, also add that exact origin to `TACTO_ALLOWED_ORIGINS`; otherwise the shared POST guard correctly rejects browser requests before they reach `/api/cloud`.

## Supabase setup

1. Create a Supabase project. Supabase Pro is not required by the code; it is an operational choice. For real production use, Pro is reasonable because it avoids free-project inactivity pauses and adds stronger backup/log retention. The schema works the same on either tier.
2. In the SQL editor, run `supabase/migrations/20261215000000_tacto_cloud.sql` once. The migration expects the Supabase-managed `auth` schema and `anon`, `authenticated`, and `service_role` roles.
3. In Authentication → Providers, enable Email/password.
4. Keep email confirmation enabled unless you intentionally want immediate password sign-in after sign-up.
5. In Authentication → URL Configuration:
   - Site URL: your production origin.
   - Redirect URLs: `https://your-domain.example/cloud` plus any controlled preview/local origins you actually use.
6. Create or copy the new publishable and secret API keys from Settings → API Keys. Prefer them over legacy `anon`/`service_role` keys.
7. Configure the environment variables above in Vercel and redeploy.

## Auth flow and cookies

- Sign-up sends a PKCE S256 challenge to Supabase. The verifier is stored only in a first-party `HttpOnly` cookie for ten minutes.
- Supabase redirects confirmed users to `/cloud?code=...`; `/api/cloud` exchanges the code server-side.
- PKCE confirmation must complete in the same browser that started sign-up because the verifier never leaves that browser. If the link is opened elsewhere, the email may still be confirmed, but the user can simply sign in with password afterward.
- Access tokens are never written to `localStorage`, `sessionStorage`, or any JavaScript-readable cookie.
- Production cookies use the `__Host-` prefix, `Secure`, `HttpOnly`, `Path=/`, and `SameSite=Strict`. Plain HTTP localhost uses non-`__Host` development names because browsers reject `Secure` cookies there.
- Expired access tokens are refreshed transparently; refresh tokens rotate. Expired or invalid sessions clear cookies server-side.
- Sign-out and delete-account clear both production and local cookie name variants.

## `/api/cloud` actions

All actions use `POST /api/cloud` with JSON `{ "action": "..." }` and inherit the shared transport guard: exact origin validation, `application/json` CSRF enforcement, 32 KB body cap, prototype-pollution/nesting guards, security headers, and a 60 requests/minute per-IP in-memory limiter. The limiter is per warm serverless instance and is best-effort: add platform-level rate limits (for example Vercel Firewall rules, with stricter limits on the auth actions) and rely on Supabase Auth throttling for cross-instance protection — see `SECURITY.md`.

| Action | Auth required | Result |
| --- | --- | --- |
| `status` | no | `{ enabled, configured, authentication: 'optional', transport: 'same-origin' }` |
| `sign-up` | no | Creates a Supabase user; either starts a session or requires email confirmation. |
| `sign-in` | no | Password sign-in; sets session cookies. |
| `exchange-code` | no | Exchanges a PKCE confirmation code using the browser's HttpOnly verifier cookie. |
| `sign-out` | no | Best-effort Supabase logout and clears cookies. |
| `session` | yes | Returns the public user plus account/credit summary. |
| `account-summary` | yes | Returns credit/subscription summary. |
| `billing-status` | yes | Returns plan, subscription state, credits, and read-only entitlements. |
| `save-spec` | yes | Creates or updates a validated spec. Updates require `specId` and `expectedRevision`; stale writes return `409`. |
| `list-specs` | yes | Lists up to 50 owned spec summaries, newest first. |
| `get-spec` | yes | Reads one owned full spec. |
| `export-spec` | yes | Compiles one owned spec into portable files (`src/App.tsx`, `src/tokens.css`, `tacto.spec.json`, `tacto.dna.json`, `AGENTS.md`) plus the exact shadcn install command; same ownership and UUID checks as `get-spec`. |
| `delete-spec` | yes | Deletes one owned spec. |
| `delete-account` | yes | Requires the current password, re-verifies it through Supabase Auth, hard-deletes the Auth user through the server-only admin endpoint, and clears cookies. |

Error responses intentionally use generic upstream messages. They do not echo Supabase internals, project details, keys, access tokens, or refresh tokens.

## Data model and authorization

The migration creates:

- `tacto_profiles`
- `tacto_specs`
- `tacto_credit_accounts`
- `tacto_credit_receipts`
- `tacto_subscriptions`
- `tacto_stripe_events`
- `tacto_billing_state`

Row-level security is enabled on every table. Anonymous users have no table grants. Authenticated users can select their own profile, credits, receipts, and subscription rows, and can CRUD only their own specs. Only the server-only `service_role`/secret-key path can execute account bootstrap and ledger functions or write billing tables.

Specs are validated server-side with the same deterministic `validateSpec` contract used by the compiler. Invalid blocks are rejected before storage. Stored spec JSON is capped at 24 KB, accounts are capped at 50 saved specs by both the endpoint and a serialized Postgres insert trigger, and API request bodies remain capped at 32 KB.

## Credit ledger semantics

- `tacto_charge_credits` is transaction-scoped and idempotent by `idempotency_key`.
- Replaying the same key with the same user/credits/cost/model returns the original receipt with `replayed: true`.
- Reusing the key with different parameters returns `idempotency-conflict`.
- User balance and global billing state are row-locked before charging.
- Unique-key races are converted into replay/conflict results instead of double charges.
- Refunds restore user credits up to the current monthly allotment (never above it through a later cycle reset) and are idempotent. The original charge receipt keeps its immutable post-charge `balance_after`; a refund writes `refund_balance_after` instead. Refunds do **not** reduce gross provider cost or the global provider-spend counter because provider cost has already occurred.
- The subscription table includes the complete Stripe subscription status vocabulary, price ID, period end, and cancel-at-period-end flag, but no webhook writes it yet.

## Verification

Run these in the repository:

```bash
node --test scripts/cloud.test.mjs
TACTO_TEST_PG_URL=postgresql://postgres:postgres@localhost:5432/postgres npm run test:sql
npm test
npm run lint
npm run typecheck
npm run build
npm run test:cloud-ui
```

`scripts/cloud.test.mjs` uses an in-process fake Supabase server. `scripts/verify-cloud-ui.mjs` drives the real React route in Chromium with same-origin API mocks and covers the disabled state, sign-up confirmation notice, PKCE code exchange, sign-in, compile, save, load, revision update, export (files, install command, clipboard, download), delete, mobile layout, account deletion, axe violations, console errors, third-party browser requests, and token-like browser storage keys. It covers public status, key non-disclosure, PKCE, cookie attributes, sign-in, refresh rotation, spec validation and concurrency, ownership, account deletion, ledger idempotency/conflict/refund behavior, and transport guards.

The migration is also verified against a real PostgreSQL database with Supabase-compatible `auth` stubs by `scripts/cloud-migration.test.mjs` + `supabase/tests/tacto_cloud.test.sql` (`npm run test:sql`, gated on `TACTO_TEST_PG_URL`; CI runs it with a postgres:16 service). The probe covered account bootstrap, initial credits, charge, replay, conflicting reuse, cost-precision rejection, refund replay, immutable refund accounting, row-level security visibility/denial, concurrent idempotency-key races, spec-quota enforcement, global-cap behavior after refunds, and SECURITY DEFINER hardening (`search_path`, schema privileges, RPC grants). Full hosted Supabase behavior still requires a one-time smoke test after provisioning a real project.

## Rollback and failure mode

To disable cloud without touching user data, set `TACTO_CLOUD_ENABLED=false` and redeploy. `/cloud` then renders the public unavailable state; the catalog and registry continue normally. Existing Supabase data remains stored in Supabase but is no longer reachable through Tacto until re-enabled.

There is no automatic migration runner in deployment. Applying or rolling back SQL migrations is an explicit operational step.
