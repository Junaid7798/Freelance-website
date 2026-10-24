# Scheduled jobs, readiness, and field vitals

Host-agnostic workers call authenticated HTTP routes on the deployed Flought origin. Store every secret in the compute host's secret manager; never put bearer tokens in URLs or client bundles.

## Jobs

| Job | Route | Secret env | Suggested cadence |
| --- | --- | --- | --- |
| Billing reconcile | `POST /api/billing/reconcile` | `BILLING_RECONCILE_SECRET` | Every **5 minutes** (minimum every minute if inbox backlog grows) |
| Mail delivery | `POST /api/jobs/mail` | `MAIL_JOB_SECRET` | Every **1–5 minutes** while transactional mail is enabled. Also queues and sends the 7-day annual renewal reminders (`renewalReminders` in the response), so this job must be scheduled before the renewal-reminder promise on the Terms and pricing pages is true. |

Both routes expect `Authorization: Bearer <secret>` with at least 32 characters. Reconcile may run up to **120 seconds** per invocation; size scheduler timeouts accordingly.

### `scripts/run-jobs.mjs`

```powershell
node scripts/run-jobs.mjs --job all --base-url https://your-origin.example
# or npm run jobs:run -- --job reconcile
```

Options:

- `--job reconcile|mail|all` (default `all`)
- `--base-url` (defaults to `NEXT_PUBLIC_SITE_URL`)
- `--dry-run` — prints JSON plans without network I/O

Each job prints one JSON summary line. The process exits **non-zero** when any job returns a non-2xx status or reconcile returns **503** with `attentionRequired: true`. Secrets are never logged.

### Reconcile `attentionRequired` (HTTP 503)

When queue health reports any nonzero counter, reconcile returns 503 and `attentionRequired: true`. Inspect `health` in the JSON body and act before clearing alerts:

| Field | Meaning | Owner action |
| --- | --- | --- |
| `founderUnassigned` | Paid early-customer annual checkout (or legacy founder checkout) without a slot assignment; the field name is kept | Reconcile provider receipts; assign or refund under service-role admin per billing runbook |
| `unresolvedEvents` | Inbox events still retrying | Fix provider/API/storage fault; do not reset until root cause is gone |
| `deadEvents` | Events exhausted retries | Manual replay or mark dead after verified provider state |
| `overdueEvents` | Lease expired while worker stalled | Ensure scheduler is running; investigate stuck workers |
| `uncertainCheckouts` | Checkout stuck in `creating` > 15 minutes | Verify Dodo session state; repair or escalate per `docs/operations/billing.md` |

## Readiness

`GET /api/health/ready` requires `Authorization: Bearer <HEALTH_READINESS_SECRET>` (≥ 32 characters). A **200** with `"status":"ready"` means database reachability plus billing and mail configuration for the selected backend. **503** with `"status":"degraded"` lists failing checks in `checks`.

```powershell
node scripts/check-readiness.mjs --base-url https://your-origin.example
# or npm run readiness:check
```

Use this for load-balancer probes and pre-deploy gates. Generic liveness stays on unauthenticated `/api/health` if present.

## Web Vitals (`POST /api/vitals`)

A small client reporter in the root layout sends LCP, INP, CLS, FCP, and TTFB via `navigator.sendBeacon` on public marketing and published profile surfaces (not Studio, account, analytics, audit, or auth). Routes are normalized server-side (`/` , `/pricing`, `/terms`, `/privacy`, `/[username]`).

| Variable | Purpose |
| --- | --- |
| `VITALS_SAMPLE_RATE` | Fraction of deliveries logged after validation (default `0.1`; `0` disables persistence) |
| `RATE_LIMIT_KEY_SECRET` | Optional pepper for shared rate-limit keys in multi-instance Supabase mode |

Accepted samples log one structured JSON line (`kind: vitals`) without IP, cookies, or raw URLs. There is no separate analytics table yet.

## Error reporting and uptime

Server errors are reported without an SDK. `src/instrumentation.ts` exports `onRequestError`, which Next calls for every uncaught server error (render, route handler, server action). `src/lib/server/errorReport.ts` does the work. No package was added and nothing loads in a browser, so the landing and public profile bundles are unchanged. `src/app/error.tsx` is unchanged and still only logs in the browser.

| Variable | Purpose |
| --- | --- |
| `SENTRY_DSN` | Optional. A Sentry DSN of the form `https://<key>@<host>/<project>`. Leave it unset until a Sentry project exists; the code then sends nothing. Set it in the Vercel project environment, not in the repo. |

Without a DSN, each server error still writes one JSON line to the Vercel runtime logs: `{"kind":"server-error", ...}`. Search for `server-error` there.

What is sent (to the Sentry envelope endpoint, with a 2 second timeout, never blocking the response):

- Error name, message (500 characters at most), stack (8 KB at most).
- The route pattern from Next, for example `/app/[username]`, never the real URL.
- Request method, router kind, route type, Next error digest.
- Environment (`VERCEL_ENV`, else `NODE_ENV`) and release (`VERCEL_GIT_COMMIT_SHA`).

What is never sent: request headers, cookies, query strings, bodies, IP addresses, the user agent, or the real path. Email addresses, bearer tokens, JWTs and URL query strings found inside the message or stack are replaced before anything leaves the process. At most one report per error name and route is sent every 60 seconds per server instance; every error is still logged.

Browser errors are not reported. Add a client SDK later only if the owner wants it, and not to the landing or public profile bundles.

### Uptime monitors to create by hand

Use any free uptime service with a 5 minute interval (UptimeRobot and Better Stack both have free tiers). Create these:

| Monitor | URL | Alert when |
| --- | --- | --- |
| Landing | `https://flought.com/` | Status is not 200, or two checks in a row fail |
| Pricing | `https://flought.com/pricing` | Status is not 200, or two checks in a row fail |
| Liveness | `https://flought.com/api/health` | Status is not 200 |
| A real profile | The URL of one published profile, for example `https://flought.com/<handle>` | Status is not 200 |
| Readiness | `https://flought.com/api/health/ready` with the header `Authorization: Bearer <HEALTH_READINESS_SECRET>` | Status is not 200, or the body does not contain `"status":"ready"` |

Set the bearer header with the monitor's custom-header feature. The readiness secret must be a different value from `BILLING_RECONCILE_SECRET` and `MAIL_JOB_SECRET`. Send alerts to the owner's email and phone. Also watch the mail job: the `flought-jobs` Worker posts to `/api/jobs/mail` every 5 minutes, so a Cloudflare Worker error alert covers it.

## Funnel counters

First-party counters of how far visitors get, with no visitor identity. A counter is a row per UTC day, step and audience holding a number. There is no cookie, no IP address, no user id and no per-visitor record, so a counter cannot say who did anything. The table is `private.funnel_daily`; it is private to the database and only the service role can call the two functions below.

Steps: `landing_view`, `audience_view`, `studio_open`, `first_link`, `publish_click`, `signup_done`, `published`, `shared`, `upgrade_view`, `checkout_started`, `paid`, `waitlist_joined`. Audiences: `influencers`, `musicians`, `visual-makers`, `general` (no audience counts as `general`).

Who writes them:

- Browser, through `POST /api/funnel` (same origin, rate limited, one report per step per page load): `studio_open`, `publish_click`, `upgrade_view` are wired today. `landing_view`, `audience_view`, `first_link` and `shared` are accepted by the route but nothing reports them yet.
- Server only (the route rejects these from a browser): `checkout_started` when a new checkout is created, and `paid` when a reconcile run moves a checkout to paid. `signup_done`, `published` and `waitlist_joined` are accepted by the database but not wired yet.
- Counters are written only on the Supabase backend. On sqlite the calls do nothing.

Reading them: the admin page has a "Funnel (30 days)" panel (`GET /api/admin/funnel?days=30`, admin allowlist only). From a terminal with the service role:

```sql
-- Last 30 days, one row per step and audience
select * from jsonb_to_recordset(public.funnel_summary(30)) as t(day date, step text, audience text, events integer);

-- Totals per step
select step, sum(events) as events
from jsonb_to_recordset(public.funnel_summary(30)) as t(day date, step text, audience text, events integer)
group by step order by events desc;
```

`funnel_summary(p_days)` accepts 1 to 90. There is no retention job; the table grows by at most 12 steps times 4 audiences rows a day.

## What is running

Recorded 21 October 2026.

- Mail delivery is live. Cloudflare Worker `flought-jobs` POSTs `https://www.flought.com/api/jobs/mail` every 5 minutes with `MAIL_JOB_SECRET`. A direct call returned `200` with `sent: 0` and `failed: 0`.
- Billing reconcile is not scheduled. Checkout and Dodo stay off, so `BILLING_RECONCILE_SECRET` is unset on purpose.
- `HEALTH_READINESS_SECRET` is set on Vercel production. On the published commit, `GET /api/health/ready` checks that the database answers. An authorized call on 21 October returned `200` with `status: ready`. A call without the secret is rejected. The working tree adds billing and mail checks in `src/lib/server/health/readiness.ts`; those checks are not on the live site until that code is deployed. Do not schedule billing reconcile until Dodo exists.

The blocks below are examples for a host that does not already have a scheduler. Do not add a second mail clock beside `flought-jobs`.

## Wiring schedulers (examples)

**GitHub Actions** (`.github/workflows/jobs.yml`):

```yaml
on:
  schedule:
    - cron: '*/5 * * * *'
    - cron: '*/2 * * * *'
jobs:
  reconcile:
    if: github.event.schedule == '*/5 * * * *'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: node scripts/run-jobs.mjs --job reconcile --base-url ${{ secrets.SITE_URL }}
        env:
          BILLING_RECONCILE_SECRET: ${{ secrets.BILLING_RECONCILE_SECRET }}
  mail:
    if: github.event.schedule == '*/2 * * * *'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: node scripts/run-jobs.mjs --job mail --base-url ${{ secrets.SITE_URL }}
        env:
          MAIL_JOB_SECRET: ${{ secrets.MAIL_JOB_SECRET }}
```

**Render cron job** — command `node scripts/run-jobs.mjs --job mail`, set `MAIL_JOB_SECRET` and `NEXT_PUBLIC_SITE_URL` in the job environment.

**Vercel Cron** — hit the origin route with a serverless function or use `curl` from a secured cron that only stores the bearer token server-side:

```bash
curl -fsS -X POST -H "Authorization: Bearer $BILLING_RECONCILE_SECRET" "$NEXT_PUBLIC_SITE_URL/api/billing/reconcile"
```

**Cloudflare Worker** — scheduled trigger `event.cron` → `fetch(origin + '/api/billing/reconcile', { method: 'POST', headers: { Authorization: 'Bearer ' + env.SECRET } })`.

**Crontab** on a VM:

```cron
*/5 * * * * cd /app && /usr/bin/node scripts/run-jobs.mjs --job reconcile >> /var/log/flought-jobs.log 2>&1
*/2 * * * * cd /app && /usr/bin/node scripts/run-jobs.mjs --job mail >> /var/log/flought-jobs.log 2>&1
```

Keep reconcile and readiness monitors on **different** secrets so a leaked probe token cannot drain the billing inbox.
