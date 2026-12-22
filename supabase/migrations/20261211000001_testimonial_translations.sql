-- Safe to run in SQL Editor for a missing or partially installed translation setup.
begin;

alter table public.testimonials
  add column if not exists feedback_version bigint not null default 1,
  add column if not exists translation_version bigint,
  add column if not exists feedback_en text,
  add column if not exists source_language text,
  add column if not exists translation_claim uuid,
  add column if not exists translation_retry_at timestamptz,
  add column if not exists translation_failed boolean not null default false;

update public.testimonials set feedback_version = 1 where feedback_version is null;
update public.testimonials set translation_failed = false where translation_failed is null;
alter table public.testimonials
  alter column feedback_version set default 1,
  alter column feedback_version set not null,
  alter column translation_failed set default false,
  alter column translation_failed set not null;

create or replace function public.reset_testimonial_translation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.feedback is distinct from old.feedback then
    new.feedback_version := old.feedback_version + 1;
    new.translation_version := null;
    new.feedback_en := null;
    new.source_language := null;
    new.translation_claim := null;
    new.translation_retry_at := null;
    new.translation_failed := false;
  end if;
  return new;
end;
$$;

drop trigger if exists testimonials_feedback_changed on public.testimonials;
create trigger testimonials_feedback_changed
before update of feedback on public.testimonials
for each row execute function public.reset_testimonial_translation();

create or replace function public.claim_testimonial_translations(claim_token uuid, review_id bigint default null)
returns table (id bigint, feedback text, feedback_version bigint)
language plpgsql set search_path = '' as $$
declare
  batch_size integer := 1;
begin
  if review_id is null then
    if not pg_try_advisory_xact_lock(58140842) then
      return;
    end if;
    select greatest(0, 3 - count(*)) into batch_size
    from public.testimonials t
    where t.translation_claim is not null and t.translation_retry_at > now();
  end if;

  return query
  with candidates as (
    select t.id
    from public.testimonials t
    where t.translation_version is distinct from t.feedback_version
      and (t.translation_retry_at is null or t.translation_retry_at <= now())
      and (review_id is null or t.id = review_id)
      and (review_id is not null or t.id in (
        select recent.id from public.testimonials recent
        order by recent.created_at desc, recent.id desc limit 200
      ))
    order by t.created_at desc, t.id desc
    limit batch_size
    for update skip locked
  )
  update public.testimonials t
  set translation_claim = claim_token, translation_retry_at = now() + interval '2 minutes'
  from candidates
  where t.id = candidates.id
  returning t.id, t.feedback, t.feedback_version;
end;
$$;

revoke all on function public.claim_testimonial_translations(uuid, bigint) from public, anon, authenticated;
grant execute on function public.claim_testimonial_translations(uuid, bigint) to service_role;

-- Make the new RPC visible to PostgREST after this transaction commits.
notify pgrst, 'reload schema';
commit;
