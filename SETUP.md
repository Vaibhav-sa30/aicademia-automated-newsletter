# Safety Papers Setup

## 1. Supabase

The application expects these tables:

- `subscribers`: `id`, `email` (unique), `active`, `created_at`
- `news_items`: `id`, `title`, `url` (unique), `summary`, `topic`, `quality_score`, `published_at`, `status`, `type`, `source_name`, `source_url`, `created_at`
- `editions`: `id`, `edition_number`, `title`, `content`, `sent_at`
- `source_fetch_logs`: per-run status, item count, and error details for each Wave 1 source

Use the existing Supabase project and tables; do not recreate populated tables. The curation script upserts by `url`.

## 2. Apply the database migrations

Run [migrations/001_newsletter_deliveries.sql](./migrations/001_newsletter_deliveries.sql) once in **Supabase → SQL Editor**. It creates the delivery ledger used to prevent duplicate sends after a partial failure.

Run [migrations/002_news_item_sources.sql](./migrations/002_news_item_sources.sql) in **Supabase → SQL Editor**. It adds `source_name` and `source_url` to `news_items`, allowing source attribution to be retained and shown in email editions. The curation script remains backward-compatible if this migration has not yet been applied, but source attribution will not be stored.

Run [migrations/003_source_fetch_logs.sql](./migrations/003_source_fetch_logs.sql) in **Supabase → SQL Editor**. It creates a source-health log with each source's last attempted fetch, success/failure status, and number of returned items. This is diagnostic logging, not a guarantee that the source's full content was captured.

## 3. GitHub Actions secrets

Run [migrations/001_newsletter_deliveries.sql](./migrations/001_newsletter_deliveries.sql) once in **Supabase → SQL Editor**. It creates a small ledger so a retry after partial delivery does not resend the newsletter to subscribers who already received that dispatch.

## 3. GitHub Actions secrets

Open the repository's **Settings → Secrets and variables → Actions** and add:

- `SUPABASE_URL`: the Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key
- `GOOGLE_API_KEY`: a Google AI Studio API key with Gemini API access

The daily curation workflow runs in GitHub's cloud at 03:00 UTC. Your Windows computer and Ollama do not need to be running.

## 4. Vercel environment variables

In the Vercel project, open **Settings → Environment Variables** and configure for **Production**:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SENDER_EMAIL`
- `SENDER_PASSWORD`

After changing variables, trigger a new Production deployment so the functions receive the updated values.

## 5. Fix Gmail SMTP authentication

The Vercel log error `534-5.7.9 WebLoginRequired` means Google rejected the SMTP login. The sender password must be an App Password:

1. Sign in to the Google account used as `SENDER_EMAIL`.
2. Enable 2-Step Verification if it is not already enabled.
3. Open Google's [App Passwords page](https://myaccount.google.com/apppasswords).
4. Create an app password for this newsletter.
5. Copy the generated password into Vercel's `SENDER_PASSWORD` value. Enter it without spaces.
6. Redeploy the Production deployment.

If Google does not offer App Passwords for this account (for example, because of account policy or Advanced Protection), use a transactional email provider instead of Gmail SMTP.

Do not paste the password into GitHub, chat, source code, or a committed `.env` file.

## 6. Verify operation

1. Open **GitHub → Actions → Daily research curation** and use **Run workflow** for a manual test.
2. Confirm the run succeeds and reports fetched candidates / saved high-signal items.
3. Check Supabase `news_items` for fresh draft rows.
4. Open the Vercel project and inspect the `/api/cron/newsletter` function logs after the scheduled dispatch, or invoke the endpoint using the Vercel Cron mechanism.
5. Confirm a test subscriber receives the message and that the edition appears in the archive.

The newsletter skips sending when there are no draft items created in the preceding seven days. It does not automatically send the historical backlog.
