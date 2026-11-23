-- FedACH Participant Directory Table
-- Stores U.S. Federal Reserve FedACH routing records for unlimited team bank lookups.

create table if not exists public.fedach_banks (
  routing_number text primary key check (routing_number ~ '^[0-9]{9}$'),
  office_code text not null default '',
  servicing_frb text not null default '',
  record_type text not null default '',
  change_date text not null default '',
  new_routing_number text not null default '',
  customer_name text not null,
  address text not null default '',
  city text not null default '',
  state_code text not null default '',
  zip_code text not null default '',
  phone text not null default '',
  institution_status text not null default '',
  data_view_code text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists fedach_banks_name_idx
  on public.fedach_banks (lower(customer_name));

alter table public.fedach_banks enable row level security;

revoke all on public.fedach_banks from anon, public;
grant select on public.fedach_banks to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'fedach_banks'
      and policyname = 'fedach_banks_select_public'
  ) then
    create policy fedach_banks_select_public on public.fedach_banks
      for select
      to anon, authenticated
      using (true);
  end if;
end $$;
