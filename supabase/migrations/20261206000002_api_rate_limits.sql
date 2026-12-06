-- Security Audit Batch 6D: Shared Supabase-Backed Atomic API Rate Limiting.
-- Idempotent migration (safe to re-run inside a single transaction block).

create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null default now(),
  request_count integer not null default 1,
  expires_at timestamptz not null
);

create index if not exists api_rate_limits_expires_at_idx
  on public.api_rate_limits (expires_at);

alter table public.api_rate_limits enable row level security;

revoke all on table public.api_rate_limits from public, anon, authenticated;
grant all on table public.api_rate_limits to service_role;

create or replace function public.check_api_rate_limit(
  p_bucket_key text,
  p_window_sec integer,
  p_max_requests integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := now();
  v_window_sec integer := greatest(1, least(coalesce(p_window_sec, 60), 86400));
  v_max_requests integer := greatest(1, least(coalesce(p_max_requests, 60), 10000));
  v_bucket text := left(trim(coalesce(p_bucket_key, '')), 160);
  v_count integer;
  v_expires timestamptz;
  v_retry_after integer;
begin
  if v_bucket = '' then
    return jsonb_build_object(
      'allowed', true,
      'count', 0,
      'remaining', v_max_requests,
      'retryAfterSec', 0
    );
  end if;

  if random() < 0.02 then
    delete from public.api_rate_limits
    where expires_at <= v_now - interval '5 minutes';
  end if;

  insert into public.api_rate_limits (bucket_key, window_start, request_count, expires_at)
  values (v_bucket, v_now, 1, v_now + make_interval(secs => v_window_sec))
  on conflict (bucket_key) do update
    set window_start = case
          when public.api_rate_limits.expires_at <= v_now then v_now
          else public.api_rate_limits.window_start
        end,
        request_count = case
          when public.api_rate_limits.expires_at <= v_now then 1
          else public.api_rate_limits.request_count + 1
        end,
        expires_at = case
          when public.api_rate_limits.expires_at <= v_now then v_now + make_interval(secs => v_window_sec)
          else public.api_rate_limits.expires_at
        end
  returning request_count, expires_at into v_count, v_expires;

  v_retry_after := greatest(1, ceil(extract(epoch from (v_expires - v_now)))::integer);

  return jsonb_build_object(
    'allowed', v_count <= v_max_requests,
    'count', v_count,
    'remaining', greatest(0, v_max_requests - v_count),
    'retryAfterSec', case when v_count <= v_max_requests then 0 else v_retry_after end
  );
end;
$$;

revoke all on function public.check_api_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.check_api_rate_limit(text, integer, integer)
  to service_role;
