-- Security Audit Batch 6C: Postgres Hardening, RLS/Grant Lockdown,
-- Announcement Summary Constraint Alignment, and Query Performance Indexes.
-- Idempotent migration (safe to re-run inside a single transaction block).

-- ============================================================================
-- 1. M1: Harden SECURITY DEFINER RPC search_path & verify service_role grants
-- ============================================================================
alter function public.workspace_usage_sync(text, text, text, text, text, text, text, text, text, text)
  set search_path = public, pg_temp;

revoke all on function public.workspace_usage_sync(text, text, text, text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.workspace_usage_sync(text, text, text, text, text, text, text, text, text, text)
  to service_role;

alter function public.record_unique_visitor(text, text, boolean)
  set search_path = public, pg_temp;

revoke all on function public.record_unique_visitor(text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.record_unique_visitor(text, text, boolean)
  to service_role;

-- ============================================================================
-- 2. M1: Enforce RLS & revoke direct anon/authenticated table grants
--    All client traffic flows through Vercel API routes using service_role.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.invite_codes enable row level security;
alter table public.tool_usage_events enable row level security;
alter table public.site_updates enable row level security;
alter table public.testimonials enable row level security;
alter table public.fedach_banks enable row level security;
alter table public.shared_custom_notes enable row level security;
alter table public.workspace_live_presence enable row level security;
alter table public.workspace_usage_counters enable row level security;
alter table public.workspace_usage_dedupe enable row level security;
alter table public.workspace_unique_visitors enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.invite_codes from public, anon, authenticated;
revoke all on table public.tool_usage_events from public, anon, authenticated;
revoke all on table public.site_updates from public, anon, authenticated;
revoke all on table public.testimonials from public, anon, authenticated;
revoke all on table public.fedach_banks from public, anon, authenticated;
revoke all on table public.shared_custom_notes from public, anon, authenticated;
revoke all on table public.workspace_live_presence from public, anon, authenticated;
revoke all on table public.workspace_usage_counters from public, anon, authenticated;
revoke all on table public.workspace_usage_dedupe from public, anon, authenticated;
revoke all on table public.workspace_unique_visitors from public, anon, authenticated;

grant all on table public.profiles to service_role;
grant all on table public.invite_codes to service_role;
grant all on table public.tool_usage_events to service_role;
grant all on table public.site_updates to service_role;
grant all on table public.testimonials to service_role;
grant all on table public.fedach_banks to service_role;
grant all on table public.shared_custom_notes to service_role;
grant all on table public.workspace_live_presence to service_role;
grant all on table public.workspace_usage_counters to service_role;
grant all on table public.workspace_usage_dedupe to service_role;
grant all on table public.workspace_unique_visitors to service_role;

revoke all on all sequences in schema public from public, anon, authenticated;
grant usage, select on all sequences in schema public to service_role;

-- ============================================================================
-- 3. M2: Align site_updates.summary CHECK constraint with api/admin.mjs
--    Announcements allow 3..2000 chars; all other categories require 10..2000.
-- ============================================================================
do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.site_updates'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%summary%'
  loop
    execute format('alter table public.site_updates drop constraint %I', r.conname);
  end loop;

  alter table public.site_updates
    add constraint site_updates_summary_length_check
    check (
      (category = 'announcement' and char_length(trim(summary)) between 3 and 2000)
      or (category <> 'announcement' and char_length(trim(summary)) between 10 and 2000)
    );
end $$;

-- ============================================================================
-- 4. M3: Performance indexes for FedACH ILIKE substring search & profile stats
-- ============================================================================
create extension if not exists pg_trgm;

create index if not exists fedach_banks_customer_name_trgm_idx
  on public.fedach_banks
  using gin (customer_name gin_trgm_ops);

create index if not exists tool_usage_events_user_created_idx
  on public.tool_usage_events (user_id, created_at desc);
