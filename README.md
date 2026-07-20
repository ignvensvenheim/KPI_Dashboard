# Jira KPI Dashboard

A public, Grafana-inspired dashboard built with Next.js. It reads Jira Cloud issues through server-side API-token authentication and displays six configurable bar-chart panels across the `IMOSHELP`, `AD`, and `ITP` projects.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Put your Jira API token in `JIRA_API_TOKEN` and generate a long random `CRON_SECRET`.
3. Install dependencies with `npm install`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

Never prefix Jira environment variables with `NEXT_PUBLIC_`; that would expose them to browsers.

## Panel configuration

Edit `src/lib/panels.ts` to change a panel's title, Jira project, color, or base JQL. The server appends the selected global date range and `ORDER BY created DESC` to every base query.

The initial configuration intentionally gives each pair of project panels the same query. Duplicate queries are de-duplicated at request time, so the initial dashboard performs only three paginated Jira searches rather than six.

## Vercel deployment

Add these Environment Variables to the Vercel project for Production and Preview:

- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_API_TOKEN`
- `CRON_SECRET`

`vercel.json` schedules `/api/cron/refresh` every day at 03:00 UTC (05:00 or 06:00 in Vilnius depending on daylight saving time). Vercel automatically sends `CRON_SECRET` as a bearer token when that variable is configured.

Dashboard query results use Next.js' persistent Data Cache with a 24-hour revalidation period. The daily cron invalidates the shared dashboard cache and validates a fresh default six-month result; the next ordinary dashboard request stores the fresh result for subsequent visitors. Manual refresh invalidates the cache and immediately returns fresh Jira data for the selected range, with a 30-second best-effort per-instance cooldown. Browser responses remain `no-store`, so the shared server cache controls Jira traffic without leaving stale responses in the browser.

## Commands

- `npm run dev` — development server
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript validation
- `npm run build` — production build
