alter table public.testimonials
  add column feedback_version bigint not null default 1,
  add column translation_version bigint,
  add column feedback_en text,
  add column source_language text,
  add column translation_claim uuid,
  add column translation_retry_at timestamptz,
  add column translation_failed boolean not null default false;

create function public.reset_testimonial_translation()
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

create trigger testimonials_feedback_changed
before update of feedback on public.testimonials
for each row execute function public.reset_testimonial_translation();

create function public.claim_testimonial_translations(claim_token uuid, review_id bigint default null)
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
