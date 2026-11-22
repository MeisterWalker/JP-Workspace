-- Profile Avatar Customization Migration
-- Adds optional avatar_key on public.profiles restricted to curated editorial avatar keys.

alter table public.profiles
  add column if not exists avatar_key text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_avatar_key_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_key_check
      check (
        avatar_key is null
        or avatar_key in (
          'fox',
          'cat',
          'owl',
          'coffee',
          'headphones',
          'plant',
          'compass',
          'wave',
          'astronaut',
          'robot'
        )
      );
  end if;
end $$;

grant update (avatar_key) on public.profiles to authenticated;
