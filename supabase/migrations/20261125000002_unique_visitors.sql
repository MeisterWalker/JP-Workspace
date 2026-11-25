-- Privacy-preserving unique human visitor analytics (service_role only)
-- Deduplicates by salted SHA-256(IP + browser family); zero raw IPs stored.

create table if not exists public.workspace_unique_visitors (
  visitor_hash text primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_visit_date date not null default current_date,
  visit_days integer not null default 1,
  last_location text not null default '',
  is_registered boolean not null default false
);

create index if not exists idx_workspace_unique_visitors_last_seen
  on public.workspace_unique_visitors (last_seen_at desc);

create index if not exists idx_workspace_unique_visitors_last_date
  on public.workspace_unique_visitors (last_visit_date desc);

alter table public.workspace_unique_visitors enable row level security;

create or replace function public.record_unique_visitor(
  p_visitor_hash text,
  p_location text default '',
  p_is_registered boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_today date := (v_now at time zone 'UTC')::date;
begin
  if coalesce(p_visitor_hash, '') = '' then
    return jsonb_build_object('ok', false);
  end if;

  insert into public.workspace_unique_visitors (
    visitor_hash,
    first_seen_at,
    last_seen_at,
    last_visit_date,
    visit_days,
    last_location,
    is_registered
  )
  values (
    p_visitor_hash,
    v_now,
    v_now,
    v_today,
    1,
    coalesce(left(p_location, 80), ''),
    coalesce(p_is_registered, false)
  )
  on conflict (visitor_hash) do update set
    last_seen_at = v_now,
    visit_days = case
      when public.workspace_unique_visitors.last_visit_date < v_today
        then public.workspace_unique_visitors.visit_days + 1
      else public.workspace_unique_visitors.visit_days
    end,
    last_visit_date = v_today,
    last_location = case
      when coalesce(excluded.last_location, '') <> '' then excluded.last_location
      else public.workspace_unique_visitors.last_location
    end,
    is_registered = public.workspace_unique_visitors.is_registered or excluded.is_registered;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.record_unique_visitor(text, text, boolean) from public, anon, authenticated;
grant execute on function public.record_unique_visitor(text, text, boolean) to service_role;
