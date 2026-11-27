-- Expand Profile Avatar Key Constraint
-- Replaces the 10-key hardcoded list with a safe format check so newly added
-- curated avatars (3D characters, anime portraits, and future packs) save cleanly.

alter table public.profiles
  drop constraint if exists profiles_avatar_key_check;

alter table public.profiles
  add constraint profiles_avatar_key_check
  check (
    avatar_key is null
    or avatar_key ~ '^[a-z0-9_-]{2,24}$'
  );
