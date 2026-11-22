-- Site Updates / Changelog Migration & Initial Seed
-- Provides admin-managed release notes visible exclusively to signed-in workspace members.

create table if not exists public.site_updates (
  id bigint generated always as identity primary key,
  title text not null check (char_length(trim(title)) between 3 and 140),
  summary text not null check (char_length(trim(summary)) between 10 and 2000),
  category text not null default 'feature' check (category in ('feature', 'improvement', 'fix', 'announcement')),
  version_tag text not null default '' check (char_length(version_tag) <= 24),
  is_pinned boolean not null default false,
  published_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists site_updates_pinned_created_idx
  on public.site_updates (is_pinned desc, created_at desc);

create index if not exists site_updates_published_by_idx
  on public.site_updates (published_by);

alter table public.site_updates enable row level security;

revoke all on public.site_updates from anon, public;
grant select on public.site_updates to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'site_updates'
      and policyname = 'site_updates_select_authenticated'
  ) then
    create policy site_updates_select_authenticated on public.site_updates
      for select
      to authenticated
      using ((select auth.uid()) is not null);
  end if;
end $$;

insert into public.site_updates (
  title,
  summary,
  category,
  version_tag,
  is_pinned,
  published_by,
  created_at
)
select
  seed.title,
  seed.summary,
  seed.category,
  seed.version_tag,
  seed.is_pinned,
  (select id from public.profiles where role = 'admin' limit 1),
  seed.created_at
from (
  values
    (
      'Typeable Date Inputs Across All Notations & Templates',
      'You can now type or paste dates directly into every notation and template field (such as 11/25/2026, 11/25/26, 112526, or 2026-11-25) without getting interrupted by a forced calendar popup. Click the calendar button on the right side of any date box whenever you prefer picking visually.',
      'improvement',
      'v2.3',
      true,
      now()
    ),
    (
      'Collapsible Workspace Sidebar & Logged-In Updates Feed',
      'Moved primary desk navigation into a collapsible left sidebar with a mobile drawer so the topbar stays uncrowded for Search (Ctrl+K), Style settings, and your account menu. Signed-in team members can check this Updates tab anytime for new workflow features.',
      'feature',
      'v2.3',
      false,
      now() - interval '15 minutes'
    ),
    (
      'Customizable Preloaded Profile Avatars',
      'Every signed-in user can personalize their workspace badge with 10 curated flat editorial illustrations (animals, desk objects, signs, and characters) or switch back to initials from the topbar account menu under Customize Avatar.',
      'feature',
      'v2.2',
      false,
      now() - interval '2 hours'
    )
) as seed(title, summary, category, version_tag, is_pinned, created_at)
where not exists (select 1 from public.site_updates);
