# Scheduled jobs, readiness, and field vitals

Host-agnostic workers call authenticated HTTP routes on the deployed Flought origin. Store every secret in the compute host's secret manager; never put bearer tokens in URLs or client bundles.

## Jobs

| Job | Route | Secret env | Suggested cadence |
| --- | --- | --- | --- |
| Billing reconcile | `POST /api/billing/reconcile` | `BILLING_RECONCILE_SECRET` | Every **5 minutes** (minimum every minute if inbox backlog grows) |
| Mail delivery | `POST /api/jobs/mail` | `MAIL_JOB_SECRET` | Every **1–5 minutes** while transactional mail is enabled |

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
