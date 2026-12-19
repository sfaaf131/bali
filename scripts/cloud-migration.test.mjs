// PostgreSQL probes for the Tacto Cloud migration (ledger, caps, refunds, RLS, quota, hardening).
// Runs against a disposable admin URL supplied via TACTO_TEST_PG_URL; skips cleanly when unset.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { after, before, test } from 'node:test'

const ADMIN_URL = process.env.TACTO_TEST_PG_URL
const skip = ADMIN_URL ? false : 'set TACTO_TEST_PG_URL to a disposable PostgreSQL admin URL to run the cloud migration probes'
const MIGRATION = new URL('../supabase/migrations/20261215000000_tacto_cloud.sql', import.meta.url).pathname
const PROBES = new URL('../supabase/tests/tacto_cloud.test.sql', import.meta.url).pathname
const DB = 'tacto_cloud_test'
const testUrl = (() => {
  if (!ADMIN_URL) return ''
  const url = new URL(ADMIN_URL)
  url.pathname = `/${DB}`
  return url.toString()
})()

const psqlSync = (url, args) => spawnSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', url, ...args], { encoding: 'utf8' })
const mustPsql = (url, args) => {
  const result = psqlSync(url, args)
  assert.equal(result.status, 0, `psql failed: ${result.stderr || result.stdout}`)
  return result.stdout
}

before(() => {
  if (!ADMIN_URL) return
  mustPsql(ADMIN_URL, ['-c', `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
  END $$;`])
  mustPsql(ADMIN_URL, ['-c', `DROP DATABASE IF EXISTS ${DB} WITH (FORCE);`, '-c', `CREATE DATABASE ${DB};`])
  mustPsql(testUrl, ['-c', `CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY, email text);
    CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;`])
  mustPsql(testUrl, ['-f', MIGRATION])
})

after(() => {
  if (!ADMIN_URL) return
  psqlSync(ADMIN_URL, ['-c', `DROP DATABASE IF EXISTS ${DB} WITH (FORCE);`])
})

test('cloud migration probes pass on PostgreSQL', { skip }, () => {
  const out = mustPsql(testUrl, ['-f', PROBES])
  assert.match(out, /TACTO_CLOUD_PROBES_OK/)
})

test('concurrent charges with the same idempotency key apply once', { skip }, async () => {
  mustPsql(testUrl, ['-c', `INSERT INTO auth.users (id, email) VALUES ('33333333-3333-4333-8333-333333333333', 'race@example.com');
    SELECT public.tacto_account_summary('33333333-3333-4333-8333-333333333333', 'race@example.com');`])
  const charge = `tacto_charge_credits('33333333-3333-4333-8333-333333333333','race-key-0001',2,0.01,'model-x',100)`
  const run = (sql) => new Promise((resolve) => {
    const child = spawn('psql', ['-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1', testUrl, '-c', sql])
    let out = ''
    let err = ''
    child.stdout.on('data', (chunk) => { out += chunk })
    child.stderr.on('data', (chunk) => { err += chunk })
    child.on('close', (code) => resolve({ code, out, err }))
  })
  const first = run(`BEGIN; SELECT public.${charge}; SELECT pg_sleep(2); COMMIT;`)
  await new Promise((resolve) => setTimeout(resolve, 400))
  const second = await run(`SELECT public.${charge};`)
  const firstResult = await first
  assert.equal(firstResult.code, 0, firstResult.err)
  assert.equal(second.code, 0, second.err)
  const combined = firstResult.out + second.out
  assert.match(combined, /"replayed": false/)
  assert.match(combined, /"replayed": true/)
  assert.doesNotMatch(combined, /idempotency-conflict/)
  const state = mustPsql(testUrl, ['-A', '-t', '-c', `SELECT credits_remaining || '|' || (SELECT count(*) FROM public.tacto_credit_receipts WHERE user_id='33333333-3333-4333-8333-333333333333') || '|' || provider_spend_usd FROM public.tacto_credit_accounts, public.tacto_billing_state WHERE tacto_credit_accounts.user_id='33333333-3333-4333-8333-333333333333' AND singleton;`]).trim()
  assert.equal(state, '23|1|0.010000')
})
