-- Centralized Team Shared Notes & Direct User-to-User Note Sharing
create table if not exists public.shared_custom_notes (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete cascade,
  share_scope text not null check (share_scope in ('team', 'direct')),
  title text not null check (char_length(trim(title)) between 1 and 100),
  category text not null check (category in ('Script', 'Note', 'Quick Snippet')),
  tag text not null default '' check (char_length(tag) <= 32),
  body text not null check (char_length(trim(body)) between 1 and 4000),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shared_custom_notes_scope_recipient_chk check (
    (share_scope = 'team' and recipient_id is null)
    or (share_scope = 'direct' and recipient_id is not null)
  )
);

create index if not exists shared_custom_notes_team_idx
  on public.shared_custom_notes (share_scope, is_pinned desc, created_at desc);

create index if not exists shared_custom_notes_recipient_idx
  on public.shared_custom_notes (recipient_id, created_at desc)
  where recipient_id is not null;

create index if not exists shared_custom_notes_author_idx
  on public.shared_custom_notes (author_id, created_at desc);

alter table public.shared_custom_notes enable row level security;

revoke all on public.shared_custom_notes from anon, public;
