# Session history (docs)

Dated work log with verification evidence. Older entries remain in [SESSION.md](../SESSION.md) at the repo root.

## 2026-10-20 — Review closure documentation and verification

### Closed in this pass (documentation)

- Aligned README, `docs/PRICING.md`, launch plans, `docs/REVIEW_2026-10-20.md`, and `docs/superpowers/plans/2026-10-20-review-and-polish.md` with shipped auth, pricing, jobs, domains code, migrate/RLS scripts, Web Vitals reporter, and test counts.
- Recorded plan checkboxes for code-complete items with **Owner:** notes where live configuration is still required (SMTP, redirect URL, cron, Cloudflare env).

### Verification (dev server stopped)

| Check | Result |
| --- | --- |
| `npm test` | **308** pass, 0 fail |
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run build` | pass |
| `node scripts/measure-home.mjs --budget` | pass — scripts **12 files**, **208,176** gzip bytes (limit **209,647** = baseline 199,663 + 5%); styles **15,675** gzip; fonts **0** |

Homepage JS budget: an earlier build that imported `next/web-vitals` measured **211,118** gzip and failed; the field reporter now uses `PerformanceObserver` in `src/components/metrics/fieldWebVitals.ts` without that package.

## 2026-10-21 — Mail clock and custom-domain decision

- `mail.flought.com` is a verified Resend sender. DNS for that name was added without changing apex `A` records, `www`, or the older `send.flought.com` records.
- Owner confirmed Supabase Auth custom SMTP and `https://www.flought.com/auth/callback` on the redirect allow-list. Auth settings are not readable from the connected database tools.
- Cloudflare Worker `flought-jobs` POSTs `https://www.flought.com/api/jobs/mail` every 5 minutes. A direct call returned `200` with `sent: 0, failed: 0`. `MAIL_JOB_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM` are set on Vercel production only. Production was redeployed from commit `0e2286d` so those variables loaded. Billing reconcile is not scheduled; checkout and Dodo stay off.
- Custom domains stay off until Pro is sold. Free needs no extra Cloudflare product. The first 100 hostnames are included on the free zone; each one after that is $0.10 per month. Recorded in `docs/operations/domains.md`.

### Owner / live setup still outstanding

1. **Restore drill:** `flought-restore-drill` (`uabguoxgcrprdshmxemp`, Tokyo) has all 29 schema migrations and a copy of the live rows: 2 accounts, 2 identities, 1 profile, 1 published page. Production `mvtrkjbrpouciqwrxost` was only read. Sessions and one-time tokens were not copied. There were no leads, assets, billing rows, or stored images to copy.
2. **Billing cron:** `POST /api/billing/reconcile` stays unscheduled until Dodo is configured. `HEALTH_READINESS_SECRET` is set on Vercel production. Production was redeployed from commit `0e2286d` (`dpl_BY8dL2UkjNXxmu4S2SKEdT17yX2H`) so the secret loaded. An authorized readiness call returned `200` / `ready` (database probe). A call without the secret was rejected. Checkout stays off.
3. **Point-in-time recovery** and a written recovery-time target in `docs/operations/backup-restore.md`. The logical copy onto `flought-restore-drill` is done. Turning on daily backups or PITR can add a charge, so leave it off until the owner accepts a quoted price.
4. **Legal review and the launch checklist** stay with the owner until launch. The draft Terms and Privacy pages keep their draft banner. The contact on those drafts is +91 77700 67030. A lawyer, a phone, and a screen reader are not being run in this pass.

Live permission check (21 Oct, drill project only, then the extra accounts were removed): anonymous visitors can read the published page `ui-review-20261020` and cannot read drafts or private account functions. A signed-in user cannot edit the other user's page, cannot see that page's private draft, and cannot see the other user's plan row. The owner of that page can open their own draft. Production was not written. Signup was rate-limited, so the two signed-in accounts were inserted on the drill project for the check and deleted afterward. The drill is back to the copied 2 accounts and 1 published page.

Checkout remains disabled; do not treat pricing previews as purchasable.

### Intentionally left in place

- **`clsx`** and **`tailwind-merge`** remain installed though currently unused — owner decides remove vs. adopt.
- **`src/lib/server/audit/store.ts`** kept for the tested Supabase audit quota adapter (unwired durable path); wire or delete in a later pass.
