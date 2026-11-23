-- Cloud Sync for Custom Scripts, Folders, Preferences & Pinned Notes
alter table public.profiles
  add column if not exists workspace_prefs jsonb not null default '{}'::jsonb;
