# Owner checklist before checkout goes live (24 October 2026)

> **Superseded on 2026-10-30:** the "nothing here is done yet" statement below is no longer true. production serves the app on the apex `https://flought.com` and `www.flought.com` redirects (308) to it; Supabase production has every migration through `20261031000200`, including the renewal migrations `20261025000100` and `20261025000200`; the production Vercel environment has `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED` and `LIVE_CHECKOUT_ENABLED` all `true` (paid checkout is on) and `DODO_PAYOUT_COUNTRY` set; the authentication cutover was seeded and finalized for 4 test accounts; there are no real users yet. Items 2 and 3 (Dodo products, the three checkout switches, payout country) are therefore done in production; the remaining owner tasks are listed in `docs/HANDOFF_2026-10-30_session4.md`. The list below is kept as history.

Only the owner can do these. Nothing here is done yet. Variable names come from `.env.example` and `docs/operations/billing.md`. Never paste a secret into chat or a commit; set it in the Vercel project settings.

## 1. Vercel access (blocks the Vercel half of every health check)

Either approve the connector link (ask for a fresh one if it has expired; each lasts 10 minutes), or run `vercel logout` then `vercel login` on this machine. The saved CLI login file has no token.

## 2. Dodo Payments

1. In **test mode** create three subscription products, all USD, no trial period, no discount, no tax-inclusive or localized pricing:
   - Pro monthly: **$6.00** every month
   - Pro annual: **$48.00** every year
   - Pro annual, early customer: **$36.00** every year
   The server compares each product's amount and recurrence with the catalog and refuses a mismatch.
2. Copy the three product ids into Vercel as `DODO_PRODUCT_PRO_MONTHLY`, `DODO_PRODUCT_PRO_ANNUAL`, `DODO_PRODUCT_PRO_ANNUAL_EARLY`.
3. Create a webhook endpoint at `<site>/api/webhooks/dodo` and set `DODO_WEBHOOK_SECRET`. Set `DODO_API_KEY` and `DODO_ENVIRONMENT=test_mode`.
4. Complete live-mode verification (business, payout country, product review). Production already holds two `live_mode` checkouts at the old prices, so the account is in live mode; the new products must be created again there at the same three amounts.
5. One real payment and one refund in live mode, with your own card, before announcing anything.
6. Write down how a 30-day refund is requested and who handles it. The pricing page and Terms promise it.

## 3. Switches in Vercel (set last, in this order, only after the migrations and code are live)

`DODO_CHECKOUT_ENABLED=true`, then `FLOUGHT_PRO_READY=true`, then `LIVE_CHECKOUT_ENABLED=true`. `DODO_PAYOUT_COUNTRY` must name the business country.

## 4. Admin access

Set `FLOUGHT_ADMIN_USER_IDS` to your Supabase account id (comma separated for more than one). The admin panel stays closed until it is set. `FLOUGHT_ADMIN_EMAILS` is ignored.

## 5. Hosting spend (decision 8, updated later on 24 Oct)

- **Stay on Vercel Hobby until the first customers have paid**, then upgrade to Pro (about $20 a month). Hobby is non-commercial only; that wait is the owner's choice.
- Supabase Pro ($25 a month) at about 10 paying customers. Until then the free plan has no automatic backups, so weekly dumps are needed (item 6).
- `DODO_PAYOUT_COUNTRY` is India.

## 6. Backups

Put the production database connection string in an environment variable on your own machine (for example `FLOUGHT_DB_URL`), never in the repo or in chat. `pg_dump` 18 is installed. Then the weekly dump script and a scheduled task can be written; ask for them once the variable exists.

## 7. Optional but recommended now

- Create a free uptime monitor (see `docs/operations/jobs-and-monitoring.md`, "Error reporting and uptime").
- Create a Sentry project and set `SENTRY_DSN` if you want server errors reported; the code does nothing without it.
- Enable the Resend connector in claude.ai settings so DMARC and mail health can be checked.
- Approve or change the DNS proposals in `docs/operations/dns-proposals-2026-10-24.md`.
- Supabase **leaked-password protection** is a Pro-plan feature; it can wait for the Pro upgrade.
