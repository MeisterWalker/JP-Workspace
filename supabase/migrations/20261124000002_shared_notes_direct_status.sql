-- Add direct_status ('pending' | 'accepted') for direct teammate share approval
alter table public.shared_custom_notes
  add column if not exists direct_status text not null default 'pending'
  check (direct_status in ('pending', 'accepted'));
