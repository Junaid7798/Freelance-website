# Handoff — 2026-10-30, end of session 4 (resume here)

Start a new session with "start session". Read this file, then `docs/codex/layout-commerce/GO_LIVE_RUNBOOK_2026-10-30.md` and `CREATOR_BUILDER_HANDOFF_2026-10-30_SESSION2.md` (on branch `codex/simple-shop-templates`) for the builder release history.

## Where production is now (all of it live on https://flought.com, `main` at the PR #32 merge `285c319` or later)
- **Creator-first builder + restored templates + auth upgrade released** (PR #30, `f3b84de`). Supabase project `mvtrkjbrpouciqwrxost` has every migration through `20261031000200` (auth proof, recovery, session and billing gates, page layout keys, builder reader, appearance, schema version). Auth cutover seeded and finalized (4 test accounts). `builder_layout_schema_version()` = 2.
- **Vercel Production env set this session (CLI, from `E:\17-10 something`, project linked there):** `FLOUGHT_AUTH_SIGNUP_ENABLED=true`, `LAYOUT_COMMERCE_WRITES_ENABLED=true`, `MIN_WRITER_VERSION=2`, `BUILDER_LAYOUT_WRITES_ENABLED=true`, `TRUST_PROXY=true`. Already present before: `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED`, `LIVE_CHECKOUT_ENABLED` (all true, so paid checkout is on), Resend, Dodo, Supabase keys. NOT set: `FLOUGHT_ANALYTICS_ENABLED` (analytics off on purpose), `FLOUGHT_GOOGLE_AUTH_ENABLED` (Google off on purpose).
- **Legal pages** (PR #31): rewritten `/terms` and `/privacy`; new `/terms/refunds`, `/terms/acceptable-use`, `/terms/copyright`, `/privacy/cookies`. Not lawyer-reviewed. Code comments `TODO(owner)` mark values the owner must supply.
- **Auth hardening** (PR #32): `/login` `/signin` `/sign-in` `/log-in` -> `/account`; `/signup` `/sign-up` -> `/account?mode=sign-up`; 10-character password policy with common-password and pattern checks (sign-in still accepts 8+); per-action rate limits (sign-in: 60 per address, 10 per address+email, 30 per email, per 15 min; Retry-After is real); invalid-link copy; resend cooldown; neutral "just signed up?" hint; `clientAddress` trusts only `x-forwarded-for` on Vercel.
- Rollback for the builder: set `BUILDER_LAYOUT_WRITES_ENABLED=false` and redeploy. Never lower `MIN_WRITER_VERSION`.
- Owner statements: no real users yet (test data only); backups not needed until paid users exist; leaked-password protection needs Supabase Pro so it stays off.

## WHAT I NEED FROM THE OWNER (nothing here can be done by the assistant)
### A. Supabase dashboard (Authentication) — blocks two auth defects
1. **Email templates:** set "Confirm sign up" to the contents of `supabase/templates/confirmation.html` and "Reset password" to `supabase/templates/recovery.html` (they use `{{ .TokenHash }}`, never `ConfirmationURL`). Today the default template is still active: a second sign-up with an unconfirmed email sends a Supabase default email whose link confirms on a plain GET and lands on `www` without signing in (defect D2).
2. **URL Configuration:** Site URL `https://flought.com` (screenshot showed `https://www.flought.com`); Redirect URLs exactly `https://flought.com/auth/callback`, `https://flought.com/account/confirm`, `https://flought.com/account/reset` (screenshot showed only the `www` callback). No wildcards.
3. Confirm: email confirmation ON, auto-confirm OFF, anonymous sign-ins OFF, manual linking OFF, Google provider OFF.
### B. Resend
4. Domains -> `mail.flought.com`: click Verify and compare the DKIM record with DNS. Gmail headers show `dkim=fail header.i=@mail.flought.com s=resend` (SPF passes; DMARC passes only through SPF with `p=none`). DNS has `resend._domainkey.mail.flought.com` and a separate `resend._domainkey.flought.com`; one may be an old key. Re-publish what Resend shows. Also turn email click tracking off.
### C. Inbound support email
5. `flought.com` and `mail.flought.com` have **no MX record**, so nothing can receive mail. Set up e.g. Cloudflare Email Routing forwarding `support@flought.com` to your Gmail and tell the assistant the address; the legal pages currently show only the phone number +91 77700 67030.
### D. Legal decisions (fill the `TODO(owner)` comments in `src/app/terms/**`, `src/app/privacy/**`, `src/components/legal/LegalPage.tsx`)
6. Legal name and postal address of the operator; city whose courts hear disputes (governing law is set to India); whether to name a data protection or grievance officer; whether to register a DMCA agent with the US Copyright Office.
7. Confirm you accept these new commitments written into the pages: 30 days' email notice before a price change takes effect at renewal; 14 days' notice of material term changes; refunds of duplicate charges whenever noticed; liability cap = greater of 12 months' fees or US$50; repeat-infringer rule after three upheld notices; minimum age 18; pro-rata refund if an account is closed without the user's fault; refund if a paid feature is removed during a paid period.
8. A lawyer review is still advisable before relying on the pages.
### E. Payments and money (owner only)
9. One real live payment, one refund, one cancel in the Dodo dashboard. Confirm Dodo is the merchant of record and how tax is shown: hosted checkout adds GST ($36 -> $42.48, $6 -> $7.08) but `/pricing` does not mention tax. Decide the wording (assistant can edit the page).
10. Check the real Dodo mode variables in Vercel (`DODO_ENVIRONMENT`, payout country) — the docs contradicted each other; production switches are on.
11. Decide whether to enable analytics (`FLOUGHT_ANALYTICS_ENABLED=true`). If yes the Privacy page must say so (the privacy page text is already conditional on the offer flag). Until then `/api/track` returns 503 by design.
12. Vercel Hobby is non-commercial-only while checkout is live: accept the risk or upgrade. Supabase Pro (backups, leaked-password protection) when paid users exist.
### F. Connections (optional)
13. Gmail MCP needs `/mcp` re-authentication in an interactive session whenever it drops (needed for email-flow retests). Vercel MCP lists no teams until `authorize_team_access` is approved; the Vercel CLI works as the fallback. Resend MCP is authorized to a different account than the app sends through.
### G. GitHub approvals
14. Dependabot: #24 (minor/patch), #26 (eslint 10), #28, #29 (actions) pass CI — say "merge them"; #25 (`@types/node` 26 vs Node 24) hold; #27 (TypeScript 7, fails typecheck) close. Close #12 (stage 4 templates; content is already in main) and review #11 (pricing typo, may now conflict).
15. Approve deleting the QA test accounts and pages (below).

## QA test data created on production (delete when approved; use Supabase MCP SQL, `auth.users` cascade, plus profiles)
- `junaidk5610+flt-t1a@gmail.com`, `+flt-t1b`, `+flt-t1c` (t1c unconfirmed), `+flt-t2a` (handle `qa-t2a-persona`, published, carries XSS-probe text, spam leads, avatar), `+flt-t2b` (handle `qa-t2b-iso`, draft). Lead emails `spam-flt-0..13@example.com`, `+flt-t2lead2`. Two unpaid hosted checkout sessions. Other pre-existing public pages `qa-learn2`, `qa-relay`, `qb-*` were created earlier in the local scratchpad dev data, not production. Production auth had 4 accounts before QA (seeded in the cutover; identify them by `created_at` before deleting anything).

## Backlog for the assistant (next session, in this order)
1. **Retest D1/D2 with a fresh test account after items A and B are done** (Gmail via `/mcp`; Playwright in the session scratchpad `pw/` — reinstall with `npm i playwright-core@1.49.1` and launch `C:/Program Files/Google/Chrome/Application/chrome.exe`). D1: "Resend email" returned 202 but no email arrived (errors are swallowed; the new log line prints provider `code`/`status`, read it with `vercel logs`). Consider sending resend/re-signup mail through the app's own Resend path with `admin.generateLink` instead of Supabase SMTP.
2. **Branch `fix/studio-polish` (worktree `C:\Users\Junaid\.codex\worktrees\simple-shop-templates\fix-auth-ux`, cut from main `285c319`, otherwise empty) — fix the Studio tester's defects:**
   - Offline save freezes Studio in "Read-only" with raw "Failed to fetch" (`src/lib/studio/useStudioProfileSave.ts` ~line 138): show "You're offline", keep Save enabled, retry.
   - `/api/leads` has no per-IP limit (only repeated same email is throttled): add a per-IP and per-handle limit with `assertAuthRateLimit`-style buckets.
   - Strip bidi control characters (U+202A-202E, U+2066-2069) from profile text on server and client (bio kept U+202E, "evil" renders reversed).
   - Pricing copy: add that tax (e.g. GST) is added at checkout where it applies; reconcile "try Pro 14 days, no card" with the Settings line "A card is charged when you continue to checkout" and the checkout page (no trial mention). `tests/legal-pricing-copy.test.cjs` enforces wording; keep asserted phrases.
   - Signed-in Studio toolbar at 430px: profile switcher shrinks to "Q", "Published" pill overflows (`src/components/studio/studio.css`, `premium-studio.css`; AGENTS.md: also check 320 and 375).
   - "Position on canvas" and Style panels look unstyled (default fieldset/labels; raw "Allowed: 0 to 10000").
   - Crop panel and freeform-confirm panel are not real dialogs: Esc must close, focus must be trapped and returned.
   - Template apply on a freeform page restyles it while the panel says it "keeps your colors"; add an honest before/after note.
   - Minor: link items without a URL show an arrow but are inert; "Return to flow-only layout" needs two clicks; Index/Launch arrow alignment on narrow screens; `/api/billing/status` returned a different `profileId` than requested (check whether account-level).
3. Reserved-handle list does not include the alias paths `signin`, `sign-in`, `log-in`, `sign-up` (needs a SQL migration plus `tests/reserved-handles.test.cjs` parity). The redirects make those handles unreachable but a person could register one.
4. SonarCloud: PR gates passed for #31 and #32 after cleanups; PR #30 failed on a gate whose condition was not visible (private project). Cognitive-complexity smells remain in `src/app/auth/callback/route.ts`, `useAccount.ts`, `reset/confirm/route.ts`.
5. Delete the QA test data after owner approval; re-run the full Studio + builder + auth Playwright pass at 320/375/430/768/1440 against production; eyeball every template screenshot (only Launch, Index, Corner were viewed); check the freeform mobile placement view (script failed once).
6. Docs hygiene: reconcile contradictory statements across `docs/operations/*` and `docs/STATUS_2026-10-25.md` (apex vs www — production serves the apex and `www` redirects 308; Dodo switches are on; newest applied migration list above). Header styles / presets UI and conversion of the other 18 templates remain unbuilt (kept `unavailable`).
7. Known accepted gaps: stored page layout that fails validation opens without its layout and the Studio shows a notice; saving replaces it (no self-service rollback, F5). `/api/vitals` can return 429 under heavy test traffic. HSTS lacks `includeSubDomains`/`preload` and CSP allows `unsafe-inline` (Next.js constraint) — left alone.

## How things work here (so the next session does not re-learn)
- Production changes need permission rules: Supabase MCP `apply_migration` and `execute_sql` were allowed by the owner; Bash needed rules for `node --env-file=* scripts/auth-cutover.mjs *` and `vercel env add *`. The auto-mode classifier denies others; never work around a denial.
- Vercel CLI works from `E:\17-10 something` (linked `.vercel`): `vercel env add NAME production`, `vercel redeploy <deployment url>`, `vercel ls`. The Vercel MCP lists no teams.
- Worktrees: `C:\Users\Junaid\.codex\worktrees\simple-shop-templates\17-10 something` (has node_modules; branch `feat/legal-hardening` merged, `codex/simple-shop-templates` recreated on origin holding only handoff docs) and `...\fix-auth-ux` (node_modules is a junction to the first). Never stage `src/app/globals.css` (generated) or untracked `docs/prototypes|research|review|screenshots`, `.claude/`. Add explicit paths only. Never push to main directly; merge via PR with `gh pr merge --merge`.
- Gates before any PR: `npm run typecheck`, `npm run lint`, `npm test` (1385 at last run), PostgreSQL rehearsal `FLOUGHT_DB_TEST_DIR=<scratch> FLOUGHT_DB_TEST_PORT=54393 node scripts/db-test/run.mjs` when SQL changes (18/18), production build needs `NEXT_PUBLIC_SITE_URL=https://flought.com`.
- Applying SQL: `mcp__claude_ai_Supabase__apply_migration` with name = migration file base name; `execute_sql` for read checks only.
