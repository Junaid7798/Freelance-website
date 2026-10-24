# Prompt for Cursor: Flought owner tasks

Paste everything below the line into Cursor, in the Flought repository. Cursor works on the owner's machine and accounts. Claude Code never sees the secrets.

---

You are helping the owner finish the account setup that Flought needs before checkout can go live. Read `docs/operations/owner-checklist-2026-10-24.md` and `docs/operations/billing.md` first. Do not edit application code, migrations or tests. This is account and environment work only.

## Rules

1. Never print, log, commit or paste a secret (API keys, webhook secrets, database strings, `.env` contents). Set secrets directly in the provider dashboard, the Vercel CLI (`vercel env add NAME production`, value typed at the prompt), or a variable on this machine. When you report back, give variable names and whether they are set, never values.
2. Do not run any database migration. Do not change DNS, Supabase, Resend or Cloudflare. Those are handled in a separate session after the owner approves the rollout plan.
3. Do not set `DODO_CHECKOUT_ENABLED`, `FLOUGHT_PRO_READY` or `LIVE_CHECKOUT_ENABLED` to true. They are switched on last, in a separate step.
4. Anything that spends money (Vercel Pro upgrade), verifies identity or business details, or charges a card is done by the owner in the browser. Open the right page, say exactly what to click, and wait.
5. No Free tier, lifetime pass or pre-sale. Two plans only.

## Tasks, in order

### A. Vercel login
Run `vercel logout`, then `vercel login`. Confirm `vercel whoami` works, then `vercel link` in the repo and confirm it points at the Flought project (team id `team_nazct6yycPdmtU1Ef1UTW4k9`). The Vercel connector login used by Claude Code is `junaid557722@gmail.com`; tell the owner which account the CLI uses.

### B. Dodo Payments, test mode first
Create three subscription products, all USD, no trial, no discount, no tax-inclusive or localized pricing:

| Product | Price | Billing |
|---|---|---|
| Pro monthly | $6.00 | every month |
| Pro annual | $48.00 | every year |
| Pro annual, early customer | $36.00 | every year |

The server compares amount and recurrence with the catalog (`src/lib/pricing/catalog.ts`: 600, 4800, 3600 cents) and refuses a mismatch. Then:

- Set these in Vercel for Preview and Production, values from the Dodo dashboard: `DODO_PRODUCT_PRO_MONTHLY`, `DODO_PRODUCT_PRO_ANNUAL`, `DODO_PRODUCT_PRO_ANNUAL_EARLY`, `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`, `DODO_ENVIRONMENT=test_mode`, `DODO_PAYOUT_COUNTRY` (the business country).
- Webhook endpoint: the final address is `https://flought.com/api/webhooks/dodo`. Today the apex still redirects to `www`, and the apex switch is done by Claude Code after the code deploy (approved, `docs/operations/dns-proposals-2026-10-24.md` proposal A). Create the endpoint with the apex address, and mark it "check after apex switch". Do not create it on `www`.
- Walk the owner through live-mode verification (business, payout country, product review). Production already holds two `live_mode` checkouts at the old prices, so the live account exists. The same three products must be created again in live mode at the same amounts. Keep the test-mode ids and the live ids in separate variables you can swap; the live ids are only set at go-live.

### C. Admin access
Find the owner's Supabase account id in the Supabase dashboard (Authentication, Users). Set `FLOUGHT_ADMIN_USER_IDS` in Vercel to that id (comma separated if more than one). `FLOUGHT_ADMIN_EMAILS` is ignored.

### D. Hosting
Open the Vercel billing page for the owner to upgrade the team to Pro (about $20 a month). Vercel Hobby is non-commercial only, so this must happen before the first real payment. The owner does the click; confirm the plan afterwards with the CLI or the dashboard.

### E. Backups
Help the owner store the production database connection string in a user-level environment variable `FLOUGHT_DB_URL` on this machine (Supabase dashboard, Project Settings, Database, connection string, session pooler). Never write it into the repo. Check that `pg_dump --version` reports 18. Do not write the backup script; Claude Code will do that once the variable exists.

### F. Refund process
Ask the owner who handles a 30-day refund request and how (for example, an email to support and a refund in the Dodo dashboard). Write the answer in `docs/operations/refund-process.md` in two short paragraphs, with no secrets. Do not edit pricing or legal pages.

## Report back

When done, reply with a short table: task, done or not, anything that blocked it, and the names (not values) of the variables now set in Vercel for each environment. Say what you could not verify.
