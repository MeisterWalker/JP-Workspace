# Testimonial English translation setup and recovery

The public Testimonials page stores the original review separately from its English translation. Translation needs both the database migration and the server-side AI provider configuration.

## Confirmed production finding

On December 22, 2026, the ordinary public `GET /api/testimonials` response returned seven reviews with `feedbackVersion: null`, `sourceLanguage: null`, no English text, and `translationStatus: unavailable`. No review text or private account data was needed for this check.

The existing `20261211000001_testimonial_translations.sql` migration provides the missing fields, edit-invalidation trigger, and service-role claim RPC. Without a feedback version, the client cannot queue translation safely. A provider failure alone does not explain a missing feedback version.

## Database repair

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

If this migration was installed through SQL Editor, reconcile the migration history before a later CLI migration push rather than blindly rerunning unrelated migrations.

## Provider setup

The server reads `SEVENAPI_API_KEY` and optional `SEVENAPI_BASE_URL`, with the existing `RAUNAI_API_KEY` / `RAUNAI_BASE_URL` fallback. Credentials belong only in server-side environment configuration. Never paste them into chat or frontend files.

The translation worker currently requests `glm-5.3-flash`. If translation starts but fails after the schema repair, inspect provider availability and model access using authorized server diagnostics. The migration cannot repair an unavailable provider or missing credentials.

## Verify the page

Open `#testimonials` and allow bounded translation processing to finish. Korean and other non-English reviews should display English with a `Show original` toggle. Already-English reviews should remain unchanged after language detection. Editing feedback must invalidate its old translation. Temporary failures retain the original and a five-minute retry cooldown.

With the local UI fix deployed, Admin cards distinguish missing database setup from an unconfigured provider. Public cards use a plain unavailable message without inventing a language. A `Check translation status` / `Retry English translation` action can resume work after transient failures; it cannot bypass the server cooldown or database setup.

Applying the schema repair enables the translator already present in production, provided its provider configuration is valid. The local diagnostic and retry improvements need a separately approved application deployment.

## Access and verification limits

This session had no connected Supabase tool, local database credentials, or database CLI connection at diagnosis. Production schema changes and live translation backfill have not been performed. Local API/browser tests use synthetic reviews; they do not establish provider success in the live deployment.
