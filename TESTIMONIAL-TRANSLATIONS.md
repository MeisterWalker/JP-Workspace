# Testimonial English translation setup and recovery

The public Testimonials page stores the original review separately from its English translation. Translation needs both the database migration and the server-side AI provider configuration.

## Confirmed production finding

On December 22, 2026, the ordinary public `GET /api/testimonials` response returned seven reviews with `feedbackVersion: null`, `sourceLanguage: null`, no English text, and `translationStatus: unavailable`. No review text or private account data was needed for this check.

The existing `20261211000001_testimonial_translations.sql` migration provides the missing fields, edit-invalidation trigger, and service-role claim RPC. Without a feedback version, the client cannot queue translation safely. A provider failure alone does not explain a missing feedback version.

## Database repair

Production repair was applied through the connected Supabase service on December 22, 2026, recorded as migration `20261222164619_testimonial_translations`. The production table was confirmed to contain only its six original columns before the repair. All seven rows now have version metadata, and the claim function and feedback-edit trigger are installed. Only `service_role` can execute the claim RPC; anonymous and authenticated clients cannot.

An aggregate checksum of the original review bodies was identical before and after the schema repair and initial translation batches. The deployed frontend was also verified to match the local status/retry implementation. The instructions below remain useful for another environment or a partial installation.

Use the Supabase project connected to this production deployment. Review and run the complete contents of:

`supabase/migrations/20261211000001_testimonial_translations.sql`

The script is transactional and rerunnable. It adds missing columns, initializes missing versions, creates or replaces the translation functions, recreates the feedback-edit trigger, preserves service-role-only RPC access, and reloads the PostgREST schema cache. It does not replace review feedback or overwrite existing translated text.

After running it, verify only setup metadata:

```sql
select
  count(*) as reviews,
  count(*) filter (where feedback_version is null) as missing_versions,
  count(*) filter (where translation_version = feedback_version) as processed_versions
from public.testimonials;

select to_regprocedure('public.claim_testimonial_translations(uuid,bigint)') is not null
  as claim_function_installed;

select exists (
  select 1 from pg_trigger
  where tgrelid = 'public.testimonials'::regclass
    and tgname = 'testimonials_feedback_changed'
    and not tgisinternal
) as feedback_edit_trigger_installed;
```

Expected: `missing_versions = 0`, and both installed flags are true. `processed_versions` can initially be zero, since translation runs when the Testimonials page opens. Do not manually mark untranslated rows as processed.

The production MCP migration timestamp differs from this repository's earlier migration filename. Reconcile migration history before a later CLI migration push rather than blindly rerunning unrelated migrations.

## Provider setup

The server reads `SEVENAPI_API_KEY` and optional `SEVENAPI_BASE_URL`, with the existing `RAUNAI_API_KEY` / `RAUNAI_BASE_URL` fallback. Credentials belong only in server-side environment configuration. Never paste them into chat or frontend files.

The translation worker currently requests `glm-5.3-flash`. If translation starts but fails after the schema repair, inspect provider availability and model access using authorized server diagnostics. The migration cannot repair an unavailable provider or missing credentials.

## Verify the page

Open `#testimonials` and allow bounded translation processing to finish. Korean and other non-English reviews should display English with a `Show original` toggle. Already-English reviews should remain unchanged after language detection. Editing feedback must invalidate its old translation. Temporary failures retain the original and a five-minute retry cooldown.

With the local UI fix deployed, Admin cards distinguish missing database setup from an unconfigured provider. Public cards use a plain unavailable message without inventing a language. A `Check translation status` / `Retry English translation` action can resume work after transient failures; it cannot bypass the server cooldown or database setup.

Applying the schema repair enables the translator already present in production, provided its provider configuration is valid. The local diagnostic and retry improvements need a separately approved application deployment.

## Access and verification

At initial diagnosis, no database connection was available. The user then connected Supabase and explicitly approved sending the seven public reviews through the application's existing PII masking to its configured AI provider and saving the translations. Production schema repair and bounded backfill followed through the existing server endpoint. The first successful batches processed one Korean review and five already-English reviews; a remaining provider failure entered the normal five-minute cooldown before retry.

All 17 prescribed/additional syntax checks and all 270 automated tests passed after the live schema change. Local API/browser tests use synthetic reviews. Live endpoint and clean-browser checks separately verify the deployed behavior; no application deployment was triggered in this session.

Final live verification: all seven reviews are ready, with one Korean-to-English translation and six already-English detections. The remaining provider failure succeeded after its five-minute cooldown. No rows remain failed, and the original-text checksum is unchanged. A clean production browser verified the real English/original toggle and all seven ready statuses with zero JavaScript errors.
