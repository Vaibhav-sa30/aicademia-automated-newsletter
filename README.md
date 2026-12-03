# Agicademia Papers

Agicademia Papers is a research-discovery and newsletter application for AI, AGI, responsible AI, AI safety, and adjacent fields.

**Live site:** https://agicademia-newsletter.vercel.app

## How the automation works

The pipeline is cloud-based. Your computer does not need to be on.

1. **Discovery and curation — GitHub Actions:** `.github/workflows/daily-curation.yml` runs daily at 03:00 UTC (08:30 IST), discovers items from the configured sources, asks Gemini Flash Lite to score and summarize them, and stores qualifying items as drafts in Supabase.
2. **Newsletter delivery — Vercel Cron:** `/api/cron/newsletter` runs daily at 09:00 UTC (14:30 IST). It sends up to ten high-scoring items curated in the last seven days, then archives the edition and marks those items as published.
3. **Website — Vercel:** serves the React/Vite subscription site and API routes.
4. **Database — Supabase:** stores subscribers, research items, and sent editions.

A failed discovery source is isolated so it does not prevent other sources from being processed. Gemini failures are logged and the affected item is skipped; an API failure is never converted into a fake low score.

## Required secrets

### Supabase delivery ledger

Run `migrations/001_newsletter_deliveries.sql` once in the Supabase SQL Editor. It records which subscribers received each dispatch so partial retries do not resend to successful recipients.

### GitHub Actions repository secrets

Configure these under **GitHub → Settings → Secrets and variables → Actions → Repository secrets**:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_API_KEY`

These are used by the daily curation workflow. Never commit real credentials.

### Vercel environment variables

Configure these for the **Production** environment and redeploy:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SENDER_EMAIL`
- `SENDER_PASSWORD`

For Gmail SMTP, `SENDER_PASSWORD` must be a Google **App Password**, not your normal Google account password. See [SETUP.md](./SETUP.md).

## Scheduling

- Curation: 03:00 UTC daily (08:30 India Standard Time).
- Newsletter: 09:00 UTC daily (14:30 India Standard Time).

The newsletter deliberately skips delivery when there are no fresh draft items from the last seven days. This prevents a stale backlog from being sent as if it were current research. Older draft rows remain in Supabase and are not deleted.

You can trigger curation manually from **GitHub → Actions → Daily research curation → Run workflow**.

## Local development

Local execution is optional. To run the site locally, use `npm install` and `npm run dev`. To run the curation script manually, provide the same three curation environment variables and run `node scripts/curate.js`.

## Operational checks

- GitHub Actions → Daily research curation: inspect the source counts and curation errors.
- Vercel → Logs → Functions: inspect `/api/cron/newsletter`.
- Supabase → Table Editor → `news_items`: inspect recent `created_at` values and draft/published status.

## Stack

- React + Vite
- Vercel Serverless Functions and Cron
- Supabase / PostgreSQL
- Gemini Flash Lite for research curation
- Nodemailer / Gmail SMTP for email delivery
