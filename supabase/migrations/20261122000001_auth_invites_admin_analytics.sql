-- JP Workspace Auth, Invites, Single Admin & Tool Analytics Schema
-- Project: JP Workspace (ncpbswmbayfmqisgkkgp)

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. Invite Codes (Server-only via service_role / sb_secret)
create table if not exists public.invite_codes (
  id bigint generated always as identity primary key,
  code text not null unique,
  label text not null default '',
  status text not null default 'active' check (status in ('active', 'used', 'revoked')),
  created_by uuid,
  used_by uuid,
  used_by_email text,
  expires_at timestamptz,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. User Profiles (Single admin enforced by partial unique index)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  role text not null default 'agent' check (role in ('agent', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  invite_code_id bigint references public.invite_codes(id) on delete set null,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_single_admin_idx
  on public.profiles ((true))
  where role = 'admin';

-- Link invite_codes creator/consumer FKs idempotently after profiles exists
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'invite_codes_created_by_fkey'
      and conrelid = 'public.invite_codes'::regclass
  ) then
    alter table public.invite_codes
      add constraint invite_codes_created_by_fkey
      foreign key (created_by) references public.profiles(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'invite_codes_used_by_fkey'
      and conrelid = 'public.invite_codes'::regclass
  ) then
    alter table public.invite_codes
      add constraint invite_codes_used_by_fkey
      foreign key (used_by) references public.profiles(id) on delete set null;
  end if;
end $$;

-- 3. Per-user & Per-tool Usage Events (Zero PII)
create table if not exists public.tool_usage_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('tool_use', 'note_use', 'desk_visit')),
  desk text not null check (desk in ('chat', 'phone', 'bank', 'overview')),
  tool_key text not null,
  note_id text,
  event_id text unique,
  created_at timestamptz not null default now()
);

-- 4. Performance & Foreign Key Indexes
create index if not exists profiles_role_status_idx
  on public.profiles (role, status);

create index if not exists profiles_invite_code_id_idx
  on public.profiles (invite_code_id);

create index if not exists invite_codes_status_created_idx
  on public.invite_codes (status, created_at desc);

create index if not exists invite_codes_created_by_idx
  on public.invite_codes (created_by);

create index if not exists invite_codes_used_by_idx
  on public.invite_codes (used_by);

create index if not exists tool_usage_events_user_id_idx
  on public.tool_usage_events (user_id);

create index if not exists tool_usage_events_created_at_idx
  on public.tool_usage_events (created_at desc);

create index if not exists tool_usage_events_tool_key_created_idx
  on public.tool_usage_events (tool_key, created_at desc);

create index if not exists tool_usage_events_note_id_idx
  on public.tool_usage_events (note_id)
  where note_id is not null;

-- 5. Immutable Column & Updated Timestamp Guard Trigger
create or replace function private.guard_profiles_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  if coalesce(current_setting('role', true), '') <> 'service_role'
     and current_user <> 'postgres' then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.email is distinct from old.email
       or new.invite_code_id is distinct from old.invite_code_id then
      raise exception 'Cannot modify restricted profile columns';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row
  execute function private.guard_profiles_update();

-- 6. Row Level Security & Least-Privilege Grants
alter table public.profiles enable row level security;
alter table public.invite_codes enable row level security;
alter table public.tool_usage_events enable row level security;

revoke all on public.profiles from anon, public;
revoke all on public.invite_codes from anon, authenticated, public;
revoke all on public.tool_usage_events from anon, public;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select on public.tool_usage_events to authenticated;

drop policy if exists tool_usage_events_select_own on public.tool_usage_events;
create policy tool_usage_events_select_own on public.tool_usage_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);
