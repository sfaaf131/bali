create extension if not exists pgcrypto;

create table public.tacto_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '' check (char_length(email) <= 254),
  plan_id text not null default 'community' check (plan_id in ('community', 'creator', 'pro', 'studio')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tacto_specs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  prompt text not null default '' check (char_length(prompt) <= 600),
  spec jsonb not null check (jsonb_typeof(spec) = 'object' and pg_column_size(spec) <= 24576),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tacto_specs_user_updated_idx on public.tacto_specs (user_id, updated_at desc);

create table public.tacto_credit_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text not null default 'community' check (plan_id in ('community', 'creator', 'pro', 'studio')),
  monthly_credits integer not null default 25 check (monthly_credits > 0),
  daily_credit_cap integer not null default 5 check (daily_credit_cap > 0),
  credits_remaining integer not null default 25 check (credits_remaining >= 0),
  cycle_started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tacto_credit_receipts (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique check (char_length(idempotency_key) between 8 and 128),
  user_id uuid not null references auth.users(id) on delete cascade,
  credits integer not null check (credits > 0),
  actual_provider_cost_usd numeric(12, 6) not null check (actual_provider_cost_usd >= 0),
  model_id text not null check (char_length(model_id) between 1 and 80),
  balance_after integer not null check (balance_after >= 0),
  refund_balance_after integer check (refund_balance_after >= 0),
  refunded boolean not null default false,
  created_at timestamptz not null default now()
);
create index tacto_credit_receipts_user_created_idx on public.tacto_credit_receipts (user_id, created_at desc);

create table public.tacto_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique check (char_length(stripe_customer_id) <= 128),
  stripe_subscription_id text unique check (char_length(stripe_subscription_id) <= 128),
  stripe_price_id text check (char_length(stripe_price_id) <= 128),
  plan_id text not null default 'community' check (plan_id in ('community', 'creator', 'pro', 'studio')),
  status text not null default 'none' check (status in ('none', 'incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')),
  cancel_at_period_end boolean not null default false,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tacto_stripe_events (
  event_id text primary key check (char_length(event_id) between 8 and 128),
  event_type text not null check (char_length(event_type) <= 80),
  processed_at timestamptz not null default now()
);

create table public.tacto_billing_state (
  singleton boolean primary key default true check (singleton),
  provider_spend_usd numeric(14, 6) not null default 0 check (provider_spend_usd >= 0),
  updated_at timestamptz not null default now()
);
insert into public.tacto_billing_state (singleton) values (true) on conflict do nothing;

create or replace function public.tacto_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tacto_profiles_updated_at before update on public.tacto_profiles for each row execute function public.tacto_set_updated_at();
create trigger tacto_specs_updated_at before update on public.tacto_specs for each row execute function public.tacto_set_updated_at();

create or replace function public.tacto_enforce_spec_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from public.tacto_specs where user_id = new.user_id) >= 50 then
    raise exception 'Tacto Cloud spec quota reached (50 specs per account).' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger tacto_specs_quota before insert on public.tacto_specs for each row execute function public.tacto_enforce_spec_quota();
create trigger tacto_credit_accounts_updated_at before update on public.tacto_credit_accounts for each row execute function public.tacto_set_updated_at();
create trigger tacto_subscriptions_updated_at before update on public.tacto_subscriptions for each row execute function public.tacto_set_updated_at();

create or replace function public.tacto_sync_account(p_user_id uuid, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.tacto_profiles%rowtype;
  v_account public.tacto_credit_accounts%rowtype;
  v_subscription public.tacto_subscriptions%rowtype;
begin
  if p_user_id is null then
    raise exception 'user id is required';
  end if;

  insert into public.tacto_profiles (id, email)
  values (p_user_id, left(coalesce(p_email, ''), 254))
  on conflict (id) do update set
    email = case when excluded.email <> '' then excluded.email else public.tacto_profiles.email end
  where public.tacto_profiles.email is distinct from case when excluded.email <> '' then excluded.email else public.tacto_profiles.email end
  returning * into v_profile;

  if v_profile.id is null then
    select * into v_profile from public.tacto_profiles where id = p_user_id;
  end if;

  insert into public.tacto_credit_accounts (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  insert into public.tacto_subscriptions (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.tacto_credit_accounts
  set credits_remaining = monthly_credits,
      cycle_started_at = now()
  where user_id = p_user_id
    and cycle_started_at + interval '1 month' <= now()
  returning * into v_account;

  if v_account.user_id is null then
    select * into v_account from public.tacto_credit_accounts where user_id = p_user_id;
  end if;

  select * into v_subscription from public.tacto_subscriptions where user_id = p_user_id;

  return jsonb_build_object(
    'profile', to_jsonb(v_profile),
    'credits', to_jsonb(v_account),
    'subscription', to_jsonb(v_subscription)
  );
end;
$$;

create or replace function public.tacto_account_summary(p_user_id uuid, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account public.tacto_credit_accounts%rowtype;
  v_subscription public.tacto_subscriptions%rowtype;
  v_spent integer;
  v_charges integer;
  v_provider_cost numeric(14, 6);
begin
  perform public.tacto_sync_account(p_user_id, p_email);
  select * into v_account from public.tacto_credit_accounts where user_id = p_user_id;
  select * into v_subscription from public.tacto_subscriptions where user_id = p_user_id;
  select coalesce(sum(credits) filter (where not refunded), 0)::integer,
      count(*) filter (where not refunded)::integer,
      coalesce(sum(actual_provider_cost_usd), 0)
    into v_spent, v_charges, v_provider_cost
  from public.tacto_credit_receipts
  where user_id = p_user_id;

  return jsonb_build_object(
    'userId', p_user_id,
    'planId', v_account.plan_id,
    'monthlyCredits', v_account.monthly_credits,
    'dailyCreditCap', v_account.daily_credit_cap,
    'creditsRemaining', v_account.credits_remaining,
    'creditsSpent', v_spent,
    'charges', v_charges,
    'providerCostUsd', v_provider_cost,
    'cycleStartedAt', v_account.cycle_started_at,
    'subscription', jsonb_build_object(
      'planId', v_subscription.plan_id,
      'status', v_subscription.status,
      'currentPeriodEnd', v_subscription.current_period_end,
      'cancelAtPeriodEnd', v_subscription.cancel_at_period_end
    )
  );
end;
$$;

create or replace function public.tacto_charge_credits(
  p_user_id uuid,
  p_idempotency_key text,
  p_credits integer,
  p_actual_provider_cost_usd numeric,
  p_model_id text,
  p_global_spending_cap_usd numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.tacto_credit_receipts%rowtype;
  v_account public.tacto_credit_accounts%rowtype;
  v_state public.tacto_billing_state%rowtype;
  v_receipt public.tacto_credit_receipts%rowtype;
  v_daily_spent integer;
  v_balance integer;
  v_cost numeric(12, 6);
begin
  if p_user_id is null
    or p_idempotency_key is null
    or char_length(p_idempotency_key) not between 8 and 128
    or p_credits is null
    or p_credits <= 0
    or p_actual_provider_cost_usd is null
    or p_actual_provider_cost_usd < 0
    or p_actual_provider_cost_usd <> round(p_actual_provider_cost_usd, 6)
    or p_model_id is null
    or char_length(p_model_id) not between 1 and 80 then
    return jsonb_build_object('ok', false, 'reason', 'invalid-request');
  end if;

  v_cost := round(p_actual_provider_cost_usd, 6);

  select * into v_existing from public.tacto_credit_receipts where idempotency_key = p_idempotency_key;
  if v_existing.id is not null then
    if v_existing.user_id = p_user_id
      and v_existing.credits = p_credits
      and v_existing.actual_provider_cost_usd = v_cost
      and v_existing.model_id = p_model_id then
      return jsonb_build_object('ok', true, 'replayed', true, 'receipt', to_jsonb(v_existing));
    end if;
    return jsonb_build_object('ok', false, 'reason', 'idempotency-conflict');
  end if;

  insert into public.tacto_credit_accounts (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.tacto_credit_accounts
  set credits_remaining = monthly_credits,
      cycle_started_at = now()
  where user_id = p_user_id
    and cycle_started_at + interval '1 month' <= now();

  select * into v_account from public.tacto_credit_accounts where user_id = p_user_id for update;
  if v_account.credits_remaining < p_credits then
    return jsonb_build_object('ok', false, 'reason', 'insufficient-credits');
  end if;

  select coalesce(sum(credits), 0)::integer into v_daily_spent
  from public.tacto_credit_receipts
  where user_id = p_user_id
    and not refunded
    and created_at >= date_trunc('day', now());
  if v_daily_spent + p_credits > v_account.daily_credit_cap then
    return jsonb_build_object('ok', false, 'reason', 'daily-cap-reached');
  end if;

  insert into public.tacto_billing_state (singleton)
  values (true)
  on conflict (singleton) do nothing;
  select * into v_state from public.tacto_billing_state where singleton for update;
  if v_state.provider_spend_usd + v_cost > coalesce(p_global_spending_cap_usd, 0) then
    return jsonb_build_object('ok', false, 'reason', 'global-cap-reached');
  end if;

  update public.tacto_credit_accounts
  set credits_remaining = credits_remaining - p_credits
  where user_id = p_user_id
  returning credits_remaining into v_balance;

  update public.tacto_billing_state
  set provider_spend_usd = provider_spend_usd + v_cost,
      updated_at = now()
  where singleton;

  insert into public.tacto_credit_receipts (
    idempotency_key, user_id, credits, actual_provider_cost_usd, model_id, balance_after
  ) values (
    p_idempotency_key, p_user_id, p_credits, v_cost, p_model_id, v_balance
  ) returning * into v_receipt;

  return jsonb_build_object('ok', true, 'replayed', false, 'receipt', to_jsonb(v_receipt));
exception
  when unique_violation then
    v_cost := round(p_actual_provider_cost_usd, 6);

    select * into v_existing from public.tacto_credit_receipts where idempotency_key = p_idempotency_key;
    if v_existing.id is not null
      and v_existing.user_id = p_user_id
      and v_existing.credits = p_credits
      and v_existing.actual_provider_cost_usd = v_cost
      and v_existing.model_id = p_model_id then
      return jsonb_build_object('ok', true, 'replayed', true, 'receipt', to_jsonb(v_existing));
    end if;
    return jsonb_build_object('ok', false, 'reason', 'idempotency-conflict');
end;
$$;

create or replace function public.tacto_refund_credits(p_idempotency_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_receipt public.tacto_credit_receipts%rowtype;
  v_balance integer;
begin
  select * into v_receipt
  from public.tacto_credit_receipts
  where idempotency_key = p_idempotency_key
  for update;

  if v_receipt.id is null then
    return jsonb_build_object('ok', false, 'reason', 'unknown-receipt');
  end if;

  if v_receipt.refunded then
    return jsonb_build_object('ok', true, 'alreadyRefunded', true, 'receipt', to_jsonb(v_receipt));
  end if;

  update public.tacto_credit_accounts
  set credits_remaining = least(credits_remaining + v_receipt.credits, monthly_credits)
  where user_id = v_receipt.user_id
  returning credits_remaining into v_balance;

  update public.tacto_credit_receipts
  set refunded = true,
      refund_balance_after = v_balance
  where id = v_receipt.id
  returning * into v_receipt;

  return jsonb_build_object('ok', true, 'alreadyRefunded', false, 'receipt', to_jsonb(v_receipt));
end;
$$;

alter table public.tacto_profiles enable row level security;
alter table public.tacto_specs enable row level security;
alter table public.tacto_credit_accounts enable row level security;
alter table public.tacto_credit_receipts enable row level security;
alter table public.tacto_subscriptions enable row level security;
alter table public.tacto_stripe_events enable row level security;
alter table public.tacto_billing_state enable row level security;

revoke all on table public.tacto_profiles, public.tacto_specs, public.tacto_credit_accounts, public.tacto_credit_receipts, public.tacto_subscriptions, public.tacto_stripe_events, public.tacto_billing_state from anon, authenticated, service_role;

grant select, insert, update, delete on table public.tacto_specs to authenticated;
grant select on table public.tacto_profiles to authenticated;
grant select on table public.tacto_credit_accounts to authenticated;
grant select on table public.tacto_credit_receipts to authenticated;
grant select on table public.tacto_subscriptions to authenticated;

grant select, insert, update, delete on table public.tacto_profiles, public.tacto_specs, public.tacto_credit_accounts, public.tacto_credit_receipts, public.tacto_subscriptions, public.tacto_stripe_events, public.tacto_billing_state to service_role;

create policy tacto_profiles_select_own on public.tacto_profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy tacto_specs_select_own on public.tacto_specs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy tacto_specs_insert_own on public.tacto_specs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy tacto_specs_update_own on public.tacto_specs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy tacto_specs_delete_own on public.tacto_specs
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy tacto_credit_accounts_select_own on public.tacto_credit_accounts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy tacto_credit_receipts_select_own on public.tacto_credit_receipts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy tacto_subscriptions_select_own on public.tacto_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on function public.tacto_sync_account(uuid, text) from PUBLIC, anon, authenticated;
revoke all on function public.tacto_account_summary(uuid, text) from PUBLIC, anon, authenticated;
revoke all on function public.tacto_charge_credits(uuid, text, integer, numeric, text, numeric) from PUBLIC, anon, authenticated;
revoke all on function public.tacto_refund_credits(text) from PUBLIC, anon, authenticated;

grant execute on function public.tacto_sync_account(uuid, text) to service_role;
grant execute on function public.tacto_account_summary(uuid, text) to service_role;
grant execute on function public.tacto_charge_credits(uuid, text, integer, numeric, text, numeric) to service_role;
grant execute on function public.tacto_refund_credits(text) to service_role;
