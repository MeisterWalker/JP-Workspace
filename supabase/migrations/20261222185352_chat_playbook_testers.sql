begin;

create table if not exists public.chat_playbook_testers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now()
);

create index if not exists chat_playbook_testers_granted_by_idx
  on public.chat_playbook_testers (granted_by);

alter table public.chat_playbook_testers enable row level security;
revoke all on table public.chat_playbook_testers from public, anon, authenticated, service_role;
grant select, insert, delete on table public.chat_playbook_testers to service_role;

notify pgrst, 'reload schema';
commit;
