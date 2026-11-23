-- Team Testimonials Migration
-- Allows each registered user to submit one rating, best feature, and feedback entry.

create table if not exists public.testimonials (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  best_feature text not null check (char_length(trim(best_feature)) between 2 and 80),
  feedback text not null check (char_length(trim(feedback)) between 10 and 800),
  created_at timestamptz not null default now()
);

create index if not exists testimonials_created_idx
  on public.testimonials (created_at desc);

alter table public.testimonials enable row level security;

revoke all on public.testimonials from anon, public;
grant select on public.testimonials to anon, authenticated;
grant insert on public.testimonials to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'testimonials'
      and policyname = 'testimonials_select_public'
  ) then
    create policy testimonials_select_public on public.testimonials
      for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'testimonials'
      and policyname = 'testimonials_insert_own'
  ) then
    create policy testimonials_insert_own on public.testimonials
      for insert
      to authenticated
      with check ((select auth.uid()) = user_id);
  end if;
end $$;
