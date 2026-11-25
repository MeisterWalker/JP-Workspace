-- Live workspace presence & usage counters (replaces Upstash Redis free-tier cap)
-- Zero em dashes; strict RLS (service_role only).

create table if not exists public.workspace_live_presence (
  client_id text not null,
  tab_id text not null,
  tool text not null default 'workspace',
  section text not null default 'workspace',
  user_name text not null default '',
  user_role text not null default 'agent',
  avatar_key text not null default '',
  last_seen_at timestamptz not null default now(),
  primary key (client_id, tab_id)
);

create index if not exists idx_workspace_live_presence_last_seen
  on public.workspace_live_presence (last_seen_at);

create table if not exists public.workspace_usage_counters (
  kind text not null check (kind in ('tool', 'note')),
  key text not null,
  count bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (kind, key)
);

create table if not exists public.workspace_usage_dedupe (
  event_id text primary key,
  created_at timestamptz not null default now()
);

create index if not exists idx_workspace_usage_dedupe_created_at
  on public.workspace_usage_dedupe (created_at);

alter table public.workspace_live_presence enable row level security;
alter table public.workspace_usage_counters enable row level security;
alter table public.workspace_usage_dedupe enable row level security;

create or replace function public.workspace_usage_sync(
  p_action text default 'stats',
  p_client_id text default '',
  p_tab_id text default '',
  p_tool text default '',
  p_note_id text default '',
  p_event_id text default '',
  p_user_name text default '',
  p_user_role text default 'agent',
  p_avatar_key text default '',
  p_section text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_cutoff timestamptz := v_now - interval '90 seconds';
  v_now_ms bigint := floor(extract(epoch from v_now) * 1000)::bigint;
  v_hb_tool text;
  v_hb_section text;
  v_row_count integer := 0;
  v_online_users jsonb := '[]'::jsonb;
  v_online_now integer := 0;
  v_tools jsonb := '{}'::jsonb;
  v_total_uses bigint := 0;
  v_note_counts jsonb := '{}'::jsonb;
  v_tool_id text;
  v_tool_uses bigint;
  v_tool_online integer;
begin
  -- Prune expired presence rows beyond the 90s live window
  delete from public.workspace_live_presence
  where last_seen_at < v_cutoff;

  if p_action = 'heartbeat' and p_client_id <> '' and p_tab_id <> '' then
    v_hb_tool := case when coalesce(p_tool, '') <> '' then p_tool else 'workspace' end;
    v_hb_section := case when coalesce(p_section, '') <> '' then p_section else v_hb_tool end;
    insert into public.workspace_live_presence (
      client_id, tab_id, tool, section, user_name, user_role, avatar_key, last_seen_at
    )
    values (
      p_client_id,
      p_tab_id,
      v_hb_tool,
      v_hb_section,
      coalesce(p_user_name, ''),
      case when p_user_role in ('admin', 'agent', 'guest') then p_user_role else 'agent' end,
      coalesce(p_avatar_key, ''),
      v_now
    )
    on conflict (client_id, tab_id) do update set
      tool = excluded.tool,
      section = excluded.section,
      user_name = case when excluded.user_name <> '' then excluded.user_name else public.workspace_live_presence.user_name end,
      user_role = case when excluded.user_name <> '' then excluded.user_role else public.workspace_live_presence.user_role end,
      avatar_key = case when excluded.avatar_key <> '' then excluded.avatar_key else public.workspace_live_presence.avatar_key end,
      last_seen_at = v_now;
  elsif p_action = 'leave' and p_client_id <> '' then
    delete from public.workspace_live_presence
    where client_id = p_client_id
      and (p_tab_id = '' or tab_id = p_tab_id);
  elsif p_action = 'use' and p_tool <> '' and p_event_id <> '' then
    insert into public.workspace_usage_dedupe (event_id, created_at)
    values (p_event_id, v_now)
    on conflict (event_id) do nothing;
    get diagnostics v_row_count = row_count;
    if v_row_count > 0 then
      insert into public.workspace_usage_counters (kind, key, count, updated_at)
      values ('tool', p_tool, 1, v_now)
      on conflict (kind, key) do update set
        count = public.workspace_usage_counters.count + 1,
        updated_at = v_now;
    end if;
    delete from public.workspace_usage_dedupe
    where created_at < v_now - interval '7 days';
  elsif p_action = 'note-use' and p_note_id <> '' and p_event_id <> '' then
    insert into public.workspace_usage_dedupe (event_id, created_at)
    values (p_event_id, v_now)
    on conflict (event_id) do nothing;
    get diagnostics v_row_count = row_count;
    if v_row_count > 0 then
      insert into public.workspace_usage_counters (kind, key, count, updated_at)
      values ('note', p_note_id, 1, v_now)
      on conflict (kind, key) do update set
        count = public.workspace_usage_counters.count + 1,
        updated_at = v_now;
    end if;
    delete from public.workspace_usage_dedupe
    where created_at < v_now - interval '7 days';
  end if;

  -- Aggregate unique online signed-in users
  with ranked as (
    select distinct on (client_id)
      client_id,
      tool,
      section,
      user_name,
      user_role,
      avatar_key,
      last_seen_at
    from public.workspace_live_presence
    where last_seen_at >= v_cutoff
      and (left(client_id, 4) = 'usr_' or user_name <> '')
    order by client_id, (tool = 'workspace') asc, last_seen_at desc
  )
  select
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'clientId', r.client_id,
          'name', case when r.user_name <> '' then r.user_name else 'Signed-in Agent' end,
          'role', coalesce(nullif(r.user_role, ''), 'agent'),
          'avatarKey', coalesce(r.avatar_key, ''),
          'section', coalesce(nullif(r.section, ''), nullif(r.tool, ''), 'workspace'),
          'tool', coalesce(nullif(r.tool, ''), 'workspace')
        )
        order by r.user_name asc, r.client_id asc
      ),
      '[]'::jsonb
    ),
    count(*)::integer
  into v_online_users, v_online_now
  from ranked r;

  -- Aggregate per-tool online & lifetime uses
  foreach v_tool_id in array array['chat-formatter', 'pif-quote', 'pay-off', 'payroll-deposits'] loop
    select coalesce(c.count, 0)
      into v_tool_uses
    from public.workspace_usage_counters c
    where c.kind = 'tool' and c.key = v_tool_id;
    v_tool_uses := coalesce(v_tool_uses, 0);

    select count(distinct p.client_id)::integer
      into v_tool_online
    from public.workspace_live_presence p
    where p.last_seen_at >= v_cutoff
      and p.tool = v_tool_id;
    v_tool_online := coalesce(v_tool_online, 0);

    v_total_uses := v_total_uses + v_tool_uses;
    v_tools := v_tools || jsonb_build_object(
      v_tool_id,
      jsonb_build_object('online', v_tool_online, 'uses', v_tool_uses)
    );
  end loop;

  -- Aggregate note counts
  select coalesce(jsonb_object_agg(c.key, c.count), '{}'::jsonb)
    into v_note_counts
  from public.workspace_usage_counters c
  where c.kind = 'note' and c.count > 0;

  return jsonb_build_object(
    'configured', true,
    'onlineNow', v_online_now,
    'onlineUsers', v_online_users,
    'totalUses', v_total_uses,
    'tools', v_tools,
    'noteCounts', v_note_counts,
    'windowSeconds', 90,
    'updatedAt', v_now_ms
  );
end;
$$;

revoke all on function public.workspace_usage_sync(text, text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.workspace_usage_sync(text, text, text, text, text, text, text, text, text, text) to service_role;
