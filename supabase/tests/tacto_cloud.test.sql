\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-4111-8111-111111111111', 'one@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'two@example.com');

DO $$
DECLARE s jsonb;
BEGIN
  s := public.tacto_account_summary('11111111-1111-4111-8111-111111111111', 'one@example.com');
  IF (s->>'creditsRemaining')::int <> 25 OR (s->>'monthlyCredits')::int <> 25 OR (s->>'dailyCreditCap')::int <> 5
     OR (s->>'planId') <> 'community' OR (s->'subscription'->>'status') <> 'none'
     OR (s->>'userId') <> '11111111-1111-4111-8111-111111111111' THEN
    RAISE EXCEPTION 'bootstrap summary mismatch: %', s;
  END IF;
  IF s ? 'providerCostUsd' THEN
    RAISE EXCEPTION 'account summary exposes internal providerCostUsd: %', s;
  END IF;
  IF (SELECT count(*) FROM public.tacto_profiles WHERE id = '11111111-1111-4111-8111-111111111111') <> 1 THEN
    RAISE EXCEPTION 'profile not bootstrapped';
  END IF;
END $$;

DO $$
DECLARE r jsonb;
BEGIN
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0001', 2, 0.01, 'model-x', 100);
  IF (r->>'ok')::boolean IS NOT TRUE OR (r->>'replayed')::boolean IS NOT FALSE OR (r->'receipt'->>'balance_after')::int <> 23 THEN
    RAISE EXCEPTION 'first charge mismatch: %', r;
  END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0001', 2, 0.01, 'model-x', 100);
  IF (r->>'ok')::boolean IS NOT TRUE OR (r->>'replayed')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'replay mismatch: %', r; END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0001', 3, 0.01, 'model-x', 100);
  IF r->>'reason' <> 'idempotency-conflict' THEN RAISE EXCEPTION 'conflict mismatch: %', r; END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0002', 1, 0.0100004, 'model-x', 100);
  IF r->>'reason' <> 'invalid-request' THEN RAISE EXCEPTION 'precision mismatch: %', r; END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0003', 99, 0.01, 'model-x', 100);
  IF r->>'reason' <> 'insufficient-credits' THEN RAISE EXCEPTION 'insufficient mismatch: %', r; END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0004', 4, 0.01, 'model-x', 100);
  IF r->>'reason' <> 'daily-cap-reached' THEN RAISE EXCEPTION 'daily cap mismatch: %', r; END IF;
  r := public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'probe-key-0005', 1, 0.01, 'model-x', 0.015);
  IF r->>'reason' <> 'global-cap-reached' THEN RAISE EXCEPTION 'global cap mismatch: %', r; END IF;
  IF (SELECT provider_spend_usd FROM public.tacto_billing_state WHERE singleton) <> 0.01 THEN RAISE EXCEPTION 'provider spend after failed charges wrong'; END IF;
END $$;

DO $$
DECLARE r jsonb; s jsonb;
BEGIN
  r := public.tacto_refund_credits('probe-key-0001');
  IF (r->>'ok')::boolean IS NOT TRUE OR (r->>'alreadyRefunded')::boolean IS NOT FALSE
     OR (r->'receipt'->>'refund_balance_after')::int <> 25 OR (r->'receipt'->>'balance_after')::int <> 23
     OR (r->'receipt'->>'refunded')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'refund mismatch: %', r;
  END IF;
  r := public.tacto_refund_credits('probe-key-0001');
  IF (r->>'alreadyRefunded')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'refund replay mismatch: %', r; END IF;
  r := public.tacto_refund_credits('no-such-receipt-key');
  IF (r->>'ok')::boolean IS NOT FALSE OR r->>'reason' <> 'unknown-receipt' THEN RAISE EXCEPTION 'unknown refund mismatch: %', r; END IF;
  s := public.tacto_account_summary('11111111-1111-4111-8111-111111111111', 'one@example.com');
  IF (s->>'creditsRemaining')::int <> 25 OR (s->>'creditsSpent')::int <> 0 OR (s->>'charges')::int <> 0
     OR s ? 'providerCostUsd' THEN
    RAISE EXCEPTION 'summary after refund mismatch: %', s;
  END IF;
END $$;

-- cycle reset restores monthly credits
UPDATE public.tacto_credit_accounts SET credits_remaining = 0, cycle_started_at = now() - interval '2 months'
  WHERE user_id = '11111111-1111-4111-8111-111111111111';
DO $$
DECLARE s jsonb;
BEGIN
  s := public.tacto_account_summary('11111111-1111-4111-8111-111111111111', 'one@example.com');
  IF (s->>'creditsRemaining')::int <> 25 OR (s->>'cycleStartedAt')::timestamptz < now() - interval '1 minute' THEN
    RAISE EXCEPTION 'cycle reset mismatch: %', s;
  END IF;
END $$;

-- two specs (one each) as table owner; then exercise RLS as authenticated user 1
INSERT INTO public.tacto_specs (user_id, name, spec) VALUES
  ('11111111-1111-4111-8111-111111111111', 'mine', '{"revision":1}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'theirs', '{"revision":1}'::jsonb);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.tacto_specs;
  IF n <> 1 THEN RAISE EXCEPTION 'RLS select leak: authenticated user sees % specs', n; END IF;
  SELECT count(*) INTO n FROM public.tacto_profiles;
  IF n <> 1 THEN RAISE EXCEPTION 'RLS profile leak: %', n; END IF;
  SELECT count(*) INTO n FROM public.tacto_credit_accounts;
  IF n <> 1 THEN RAISE EXCEPTION 'RLS credit accounts leak: %', n; END IF;
  UPDATE public.tacto_specs SET name = 'pwned' WHERE user_id = '22222222-2222-4222-8222-222222222222';
  DELETE FROM public.tacto_specs WHERE user_id = '22222222-2222-4222-8222-222222222222';
  INSERT INTO public.tacto_specs (user_id, name, spec) VALUES ('11111111-1111-4111-8111-111111111111', 'mine-2', '{"revision":1}'::jsonb);
  BEGIN
    INSERT INTO public.tacto_specs (user_id, name, spec) VALUES ('22222222-2222-4222-8222-222222222222', 'fake', '{"revision":1}'::jsonb);
    RAISE EXCEPTION 'cross-tenant insert allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.tacto_credit_accounts (user_id) VALUES ('11111111-1111-4111-8111-111111111111');
    RAISE EXCEPTION 'authenticated could write credit accounts';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.tacto_billing_state SET provider_spend_usd = 0;
    RAISE EXCEPTION 'authenticated could update billing state';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.tacto_charge_credits('11111111-1111-4111-8111-111111111111', 'rls-key-0001', 1, 0.01, 'm', 100);
    RAISE EXCEPTION 'authenticated could execute ledger RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    CREATE TABLE public.tacto_shadow (id int);
    RAISE EXCEPTION 'authenticated could create objects in schema public';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.tacto_specs WHERE user_id = '22222222-2222-4222-8222-222222222222') <> 1 THEN
    RAISE EXCEPTION 'cross-tenant delete/update affected other user row';
  END IF;
  IF (SELECT count(*) FROM public.tacto_specs WHERE user_id = '11111111-1111-4111-8111-111111111111') <> 2 THEN
    RAISE EXCEPTION 'own inserts count wrong';
  END IF;
END $$;

SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM 1 FROM public.tacto_specs;
    RAISE EXCEPTION 'anon could read specs';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.tacto_account_summary('11111111-1111-4111-8111-111111111111', 'x@example.com');
    RAISE EXCEPTION 'anon could call account summary RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

-- quota trigger: user 2 has 1 spec; add 49, then the 51st must fail
DO $$
DECLARE i int; s jsonb := '{"revision":1}'::jsonb;
BEGIN
  FOR i IN 2..50 LOOP
    INSERT INTO public.tacto_specs (user_id, name, spec, revision) VALUES ('22222222-2222-4222-8222-222222222222', 'quota-' || i, s, 1);
  END LOOP;
  IF (SELECT count(*) FROM public.tacto_specs WHERE user_id = '22222222-2222-4222-8222-222222222222') <> 50 THEN
    RAISE EXCEPTION 'quota setup count wrong';
  END IF;
  BEGIN
    INSERT INTO public.tacto_specs (user_id, name, spec, revision) VALUES ('22222222-2222-4222-8222-222222222222', 'quota-overflow', s, 1);
    RAISE EXCEPTION 'quota trigger did not fire';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- SECURITY DEFINER hardening: safe search_path, no anon/authenticated DDL, no ledger execute grant
DO $$
DECLARE fn regprocedure; cfg text[];
BEGIN
  IF has_schema_privilege('anon', 'public', 'CREATE') OR has_schema_privilege('authenticated', 'public', 'CREATE') THEN
    RAISE EXCEPTION 'anon/authenticated still hold CREATE on schema public';
  END IF;
  FOR fn IN
    SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
  LOOP
    SELECT proconfig INTO cfg FROM pg_proc WHERE oid = fn;
    IF cfg IS NULL OR NOT EXISTS (SELECT 1 FROM unnest(cfg) c WHERE c LIKE 'search_path=%' AND c NOT LIKE '%public%') THEN
      RAISE EXCEPTION 'SECURITY DEFINER function % lacks a safe search_path', fn;
    END IF;
  END LOOP;
  IF has_function_privilege('anon', 'public.tacto_charge_credits(uuid,text,integer,numeric,text,numeric)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.tacto_charge_credits(uuid,text,integer,numeric,text,numeric)', 'EXECUTE') THEN
    RAISE EXCEPTION 'ledger RPC executable by anon/authenticated';
  END IF;
END $$;

SELECT 'TACTO_CLOUD_PROBES_OK' AS result;
ROLLBACK;
