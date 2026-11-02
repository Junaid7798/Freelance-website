# Flought production readiness, 2 November 2026

Single go-live record for the solo owner. Audited at commit `0d756d5` (PR #63 merge, branch `feat/studio-inspector`). Every "Done" below cites a file, command output or live response that the auditor saw. Anything else is written **Unverified**, **Owner-reported** or **Owner to confirm**. This document changed no code, environment variable, billing, DNS, Vercel, Supabase or Dodo setting.

Evidence labels used in the tables:

- **Seen live** = the auditor ran a read-only request on 2 Nov 2026 (HEAD or GET against public URLs, `gh run list`).
- **Doc** = stated in a repo file the auditor read. Docs are dated; the date is given where it matters.
- **Lead-reported** = given to the auditor by the lead on 2 Nov and not re-run here.
- **Owner-reported** = stated by the owner on 2 Nov, no evidence in the repo.

---

## 1. Verdict

**READY WITH OWNER ACTIONS.**

The app is deployed, CI is green, the apex serves the app, the legal pages exist and are linked from the footer, mail authentication passes, one real live payment and an in-app cancel were completed on 31 Oct, and the code gates are clean. What stands between the site and taking real customers' money is not code. It is five owner-side items: (1) Vercel is probably still on Hobby, which is non-commercial, while checkout is live; (2) nobody has confirmed from the repo that Dodo is in live mode with the right products, webhook and payout details (the 31 Oct payment suggests yes); (3) no database backup has ever been taken and the free Supabase plan has none; (4) the billing reconcile schedule is documented two contradictory ways; (5) the Supabase URL settings and the Resend/Cloudflare worker target were last recorded as "open" or "to verify". Real-device, screen-reader and photo-upload testing has not been done on hardware and will not be before launch (owner-accepted, see Decisions). AI image rights have no paid legal review (owner-accepted). Nothing found is a code blocker.

---

## 2. Decisions recorded 2 Nov 2026

Owner decisions given on 2026-11-02, recorded as stated, with what the repo shows.

| # | Date | Decision (owner's words, condensed) | State and notes |
|---|---|---|---|
| D1 | 2026-11-02 | **Live Dodo cancel test:** the owner says it was done earlier and they have a screenshot, but it was never documented. | **Owner-reported, evidence not in repo.** Partial documentary trace exists: `docs/HANDOFF_2026-10-31_session5.md` (section "payment verified") records a cancel from `/account` on the paid test (`junaid557722@gmail.com`, Pro monthly $7.08 incl. GST, live mode): "Dodo confirmation email, 'Cancels on December 1, 2026'". That is an in-app cancel, not a screenshot. Not recorded anywhere: whether the $7.08 was refunded, and whether the subscription actually moved to `cancelled` on its billing date (30 Nov / 1 Dec, still in the future). `docs/operations/billing.md` itself still says the cancel call is "Unverified against the live provider". `docs/operations/evidence/` does not exist. **To-do for owner:** save the screenshot(s) as `docs/operations/evidence/2026-dodo-live-cancel.png` (create the folder; not created by this audit), and add a line in `docs/operations/billing.md` pointing at it. |
| D2 | 2026-11-02 | **AI-generated images:** no paid legal review. Owner accepts the risk, will go live and handle issues if they arise. Keep the existing disclosure. | Recorded. This replaces Decision 5 of `docs/DECISIONS_2026-10-24.md` ("fixed-fee legal review before launch") and the "legal review" item in `docs/codex/layout-commerce/GO_LIVE_RUNBOOK_2026-10-30.md` and `docs/operations/refund-process.md`. **Residual risk, stated factually:** commercial-use rights for the generated images, and any person's likeness resemblance, are untested by counsel; Terms, Privacy and community-design rules are also not lawyer-reviewed (`docs/HANDOFF_2026-10-30_session4.md` item D8: "a lawyer review is still advisable"). **The existing disclosure** is one sentence in `src/app/terms/page.tsx:130`: "Some imagery we supply may be created with AI tools or show illustrative people and content." The visible on-gallery label that Decision 5 and `MASTER_PLAN_2026-10-24.md` line 1223 call for ("Example photos are AI-generated", in the gallery and on previews) was **not found** in `src/app/templates`, `src/components/templates`, `src/components/landing` or `src/app/pricing`. The owner said to keep what exists; this is recorded so the gap is a choice, not a surprise. |
| D3 | 2026-11-02 | **Real-device, screen-reader and photo-upload testing:** to be done by the team via emulation + automated a11y + manual keyboard. | **Real hardware testing is NOT done and is not planned.** No physical phone, no NVDA/JAWS/VoiceOver run, no real camera-roll photo upload. Results go in section 7 "Production QA results" (placeholder). `docs/operations/deployment.md` line 46 already says physical-device and screen-reader checks "remain explicit release evidence, not inferred from a successful build". |
| D4 | 2026-11-02 | **Checkout requires the Vercel Pro upgrade** (Hobby is non-commercial) **and the apex `flought.com` must serve the app** (www redirects). Both remain owner actions involving money/DNS. | Vercel Pro: **NOT DONE / owner to confirm** (nothing in the repo proves the plan; the Vercel MCP returned 403 on 1 Nov, `HANDOFF_2026-11-01_session7.md`). Apex: **appears DONE**, see gate G3 and section 5. This supersedes Decision 8 of `DECISIONS_2026-10-24.md` ("stay on Hobby until the first customers have paid"). |
| D5 | 2026-11-02 | **Pricing/trial wording:** until the first paying customer exists the owner will pay the single-dollar test themselves on a subscription; no public copy change decided. | Recorded as stated. **Exact meaning: TO CONFIRM WITH OWNER.** Possible readings: (a) the owner makes one real subscription purchase as "the first customer" (they already did one on 31 Oct at $7.08); (b) the owner wants a $1 test product or coupon. If (b): `docs/operations/billing.md` says checkout verification rejects any product whose amount, recurrence or discount differs from the catalog (`PRICE_CENTS` 600/4800/3600 in `src/lib/pricing/catalog.ts`), and `DECISIONS_2026-10-24.md` notes that a discount code was rejected because checkout sends none and payment checks reject a charge below the checkout amount. So a $1 product or code would be refused by the server without a code change. No pricing change is made or proposed here. Public copy today (seen live, `/pricing`): "14-day trial", "Your first publish starts 14 days of Pro, with no card.", "Free includes up to 5 links." |
| D6 | 2026-11-02 | **QA accounts** `+flt-t6a`, `+flt-authcheck-20261031`, `+flt-qa-20261101` and **pages** `qa-t6a-persona`, `qa-s7-studio`: owner authorised deletion; the lead will execute after final QA. | Checklist row in section 5 (item 14). Seen live: `https://flought.com/qa-s7-studio` still returns 200. Four original seeded accounts must not be touched (`HANDOFF_2026-10-31_session5.md`). |
| D7 | 2026-11-02 | **"Made with Flought" link says `archetype=bento` for Persona:** leave as is. | Recorded. Why: the query parameter only identifies the page's internal layout family for attribution (`src/components/profile/*/…ProfilePage.tsx`: `/?ref=<username>&archetype=${layout}`). It is accurate to stored data. Changing it would change rendered HTML and break the frozen engine render hashes (`tests/engine-stage2-approved.test.cjs`, `tests/engine-legacy-golden.test.cjs`; `AGENTS.md`: never regenerate legacy goldens for a redesign). |
| D8 | 2026-11-02 | **Plan chip label:** the Studio toolbar chip shows "Free" for a page without Pro. | **Wording inconsistency. At the audited commit `0d756d5` it is not fixed:** `src/lib/studio/planChip.ts:24` returns `{ label: 'Free' }`. (While this audit ran, an uncommitted edit by someone else appeared in the working tree changing it to `'Not on Pro'`, with a test change; the auditor did not make or verify it, and it is not in production until committed and deployed.) `docs/PRICING.md` says `docs/PRICING.md` says "There is no permanent Free plan". Recommended label: **"Not on Pro"** (or "Trial ended" when the page had a trial). The same word appears in other places the owner may want to align at the same time: `src/app/pricing/layout.tsx:13` (meta description "Free includes up to N links", seen live), `src/components/audience/AudiencePage.tsx:135` ("After the trial, Free includes up to…"), `src/lib/gifts/view.ts:33`, `src/components/admin/AdminPages.tsx:14`. `src/lib/pricing/offerCopy.ts` also says "Free" only when checkout is closed. |

---

## 3. Go-live gate table

State key: **DONE** (proved), **PARTIAL**, **OPEN** (owner action), **UNVERIFIED** (no evidence either way), **ACCEPTED RISK** (owner decision).

| # | Gate | State | Evidence | Owner action |
|---|---|---|---|---|
| G1 | **App deploy** | DONE | Seen live 2 Nov: `https://flought.com/` 200, `Server: Vercel`, CSP and HSTS headers present, `/api/health` 200. `gh run list` CI on `c8948ca` success. Uptime workflow success at 2026-11-02T06:09Z, 2026-11-01T23:37Z, 2026-11-01T19:44Z. Deploys are Vercel Git on push to `main` (`docs/operations/accounts-and-launch.md`, superseded banner). | None for deploy. See G4 for the Vercel plan. |
| G2 | **CI** | DONE (limited) | `.github/workflows/ci.yml` runs `npm ci --ignore-scripts`, `typecheck`, `lint`, `test` on pull requests to `main` only. It does **not** run `npm run build`, the DB tests or the homepage budget; those were run locally (Lead-reported, section 7). One cancelled CI run on `949cd7b` is a superseded run (a later run on the same branch succeeded). | None. Optional: add `npm run build` + `scripts/home-budget.mjs` to CI. |
| G2a | **SonarCloud** | OPEN (cause unknown) | Lead-reported: PR #63 merged with the SonarCloud analysis failing ("The last analysis has failed"). `gh pr view 63` shows `SonarCloud Code Analysis: CANCELLED`, `Typecheck, lint and test: SUCCESS`. Lead-reported: the same failure (conclusion cancelled) occurred on `main` commit `e548e6e` at 2026-11-01T16:23Z right after PR #61 merged, while PR-branch analyses showed "Quality Gate passed". So post-merge analysis of `main` fails independently of PR #63; it is a **pre-existing SonarCloud issue**, not caused by the Studio inspector work. The project is private, so the reason is not visible from outside (`HANDOFF_2026-10-30_session4.md` backlog 4: "a gate whose condition was not visible"). | **Owner:** SonarCloud, project Flought, **Background Tasks** (and the analysis for pull request 63 and for `main`) and read the error. Likely categories: project token/CI-based vs automatic analysis conflict, quota/size limit, or a scanner timeout. Not a launch blocker for users; it blocks trust in the quality gate. |
| G3 | **Domain, DNS, SSL** | DONE (verify steps in section 5) | Seen live 2 Nov: `curl -sI https://www.flought.com` returns `308 Permanent Redirect`, `location: https://flought.com/`. `http://flought.com/` 308 to https. `Strict-Transport-Security: max-age=63072000` (no `includeSubDomains`/`preload`, accepted gap in `HANDOFF_2026-10-30_session4.md` item 7). Docs: apex made canonical 2026-10-30 (`dns-proposals-2026-10-24.md` banner; `GO_LIVE_RUNBOOK_2026-10-30.md` "Observed production state"). SSL "Full (strict)" on Cloudflare is Doc-only (`accounts-and-launch.md`, 20 Oct). | Confirm Cloudflare SSL mode still Full (strict) (Unverified since 20 Oct). |
| G4 | **Vercel plan (commercial use)** | OPEN, owner to confirm | `docs/PRICING.md` and `DECISIONS_2026-10-24.md` #8: Hobby until first paid customers, then Pro (about $20/month). Hobby is non-commercial. Checkout is already live in production (G6). Nothing in the repo shows Pro. The Vercel MCP gave 403 on 1 Nov; not queried in this audit. | **Owner:** confirm the plan; upgrade before relying on real customers. Steps in section 5 (item 2). |
| G5 | **Auth and email** | PARTIAL | Resend DKIM, SPF, DMARC all PASS for `mail.flought.com` in Gmail headers (`HANDOFF_2026-10-31_session5.md` UPDATE). Sign-up, confirm, resend, reset verified on production with Playwright + Gmail 31 Oct (same file, "Verified on production"). Rate limits verified (10 attempts per email, lead limiter 5 then 429). `support@flought.com` Cloudflare Email Routing forwards to the owner's Gmail (tested 31 Oct). Google sign-in: `HANDOFF_2026-11-01_upgrade.md` says enabled 1 Nov (`FLOUGHT_GOOGLE_AUTH_ENABLED=true`) but **a real Google login was never completed**. | **Owner:** (a) Supabase dashboard URL Configuration: Site URL `https://flought.com`; Redirect URLs exactly `https://flought.com/auth/callback`, `/account/confirm`, `/account/reset`. Recorded "still open" on 31 Oct; Unverified since. (b) Try one Google login. (c) Confirm email confirmation ON, auto-confirm OFF, anonymous sign-ins OFF (`docs/operations/auth-settings.example.json`). |
| G6 | **Billing / Dodo** | PARTIAL | Docs: production env has `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED`, `LIVE_CHECKOUT_ENABLED` all `true`, `DODO_PAYOUT_COUNTRY` set (`GO_LIVE_RUNBOOK_2026-10-30.md`; env changes by CLI 30 Oct). Seen live: `/pricing` shows the 14-day trial copy and early-price lines, which the code only renders when `liveCheckoutOpen()` is true (`src/lib/billing/liveCheckout.ts`: requires `DODO_ENVIRONMENT === 'live_mode'` plus the three flags). Doc: real live payment on 31 Oct, DB showed checkout `paid`, subscription `active`, entitlement `pro/active/dodo` (`HANDOFF_2026-10-31_session5.md`). Seen live: `/api/billing/status` returns 401 unauthenticated (expected). **Not provable from outside:** that the Dodo account, three products, webhook URL and payout details are correct and live-mode (the code path above implies `live_mode`; the payment test supports it). Refund of the test payment: not recorded. Cancel: see D1. | **Owner:** confirm in the Dodo dashboard that (1) mode is Live, (2) the three products match $6 / $48 / $36 USD, (3) the webhook points at `https://flought.com/api/webhooks/dodo`, (4) payout and business verification are complete; refund the $7.08 if wanted; drop the cancel screenshot into `docs/operations/evidence/`. |
| G6a | **Billing reconcile job** | UNVERIFIED (docs conflict) | The webhook route only stores events (`src/lib/server/billing/inbox.ts` `receiveWebhook` calls `billing_receive_event`); `POST /api/billing/reconcile` processes them. `docs/operations/jobs-and-monitoring.md` ("What is running", 21 Oct) says "Billing reconcile is not scheduled". `docs/archive/handoffs-2026-10/HANDOFF_2026-10-26_session2.md` line 14 says the `flought-jobs` Worker also posts `/api/billing/reconcile`. The 31 Oct payment reached `pro/active/dodo`, so a reconcile ran at least once; that does not prove it runs continuously. `.github/workflows/uptime.yml` only checks the route answers 401 anonymously. | **Owner:** Cloudflare, Workers, `flought-jobs`: confirm cron triggers for both `/api/jobs/mail` and `/api/billing/reconcile`, and that the target host is `https://flought.com` (not `www`, whose redirect would drop the Authorization header, `dns-proposals-2026-10-24.md` Proposal A step 4). |
| G6b | **Renewal reminder email** | UNVERIFIED live | Built and promised on `/pricing` (`src/app/pricing/page.tsx:45`) and Terms. Migration `20261025000200` applied (Doc). Depends on `flought-jobs` mail cron (G6a). Never exercised against a real annual renewal. | Covered by G6a. First real exercise is 7 days before the first annual renewal. |
| G6c | **Trial switch (database)** | UNVERIFIED | `docs/PRICING.md`: a trial runs only when the three env flags are true **and** `private.runtime_config.trials_enabled` is on. The public page already advertises the trial (seen live). Nothing read here shows the DB flag. If it is off, the page promises a trial that never starts. | **Owner/lead:** read-only check in the Supabase SQL editor: `select * from private.runtime_config;` (look at `trials_enabled`). Do not change it without deciding with the pricing copy. |
| G7 | **Legal pages** | DONE (not lawyer-reviewed) | Seen live 2 Nov, all 200: `/terms`, `/privacy`, `/terms/refunds`, `/terms/acceptable-use`, `/terms/copyright`, `/privacy/cookies`. All six are in the site footer (`src/components/Footer.tsx`) and in `src/app/sitemap.ts`. Terms and Privacy are linked from the sign-in screen (`AccountAccess.tsx:111`). Operator named: ZK Enterprises, Aurangabad, Maharashtra 431001 (`src/components/legal/LegalPage.tsx`). Contact: `support@flought.com` and phone. Refund process: `docs/operations/refund-process.md`. **Gaps found:** (1) `/pricing` contains the refund promise text but no direct link to Terms or Refunds in the page body (the shared footer carries them); (2) published creator pages show only a "Made with Flought" link, no Terms/Privacy/report link (grep of the four profile renderers); (3) one `TODO(owner)` remains: a street address line (`LegalPage.tsx:16`); (4) `docs/legal/DRAFT_commerce_2026-10.md` (affiliate and product-link wording) is a draft; live Terms mention affiliate disclosures (3 hits in `src/app/terms/page.tsx`) but the draft's "legal sign-off" questions were never closed. | Accepted: no paid legal review (D2). Optional: add street address; add a Terms link next to the pricing refund sentence. |
| G8 | **Database, backups, restore, rollback** | OPEN (accepted until paid users) | Supabase `Flought` (`mvtrkjbrpouciqwrxost`, Tokyo, Postgres 17), 61 migration files in `supabase/migrations/`, newest `20261101000300_reserve_templates_handle`, applied through the MCP (`HANDOFF_2026-11-01_session6_final.md`). `docs/operations/backups.md`: free plan has no automatic backups; `scripts/backup-db.mjs` and `scripts/backup-storage.mjs` exist but "no dump of the real database has been taken yet"; `FLOUGHT_DB_URL` never set. Restore drill project `flought-restore-drill` was last populated 21 Oct with 29 migrations (`docs/SESSION.md`), so it is stale. `docs/operations/backup-restore.md` RPO and RTO are `_TBD_`. Function snapshot for rollback exists: `docs/operations/rollback/production-function-snapshot-2026-10-24.sql` (for the 24 Oct batch only). Owner statement (30 Oct): backups not needed until paid users exist. A real payer now exists (the owner). | **Owner:** before the first outside customer pays, set `FLOUGHT_DB_URL`, run `node scripts/backup-db.mjs --check` then `node scripts/backup-db.mjs`, schedule it weekly, do one restore into `flought-restore-drill`, fill RPO/RTO. Supabase Pro ($25/month, daily backups) at about 10 paying customers (Decision 8). |
| G9 | **Monitoring, uptime, jobs** | PARTIAL | Hourly GitHub `Uptime` workflow checks `/`, `/pricing`, `/studio`, `/for/musicians`, `/api/health` for 200 and `/api/jobs/mail`, `/api/billing/reconcile` for 401 (`uptime.yml`; last 3 runs success). Server errors log `{"kind":"server-error"}` to Vercel logs; Sentry only if `SENTRY_DSN` is set (Unverified, not set per docs). External 5-minute uptime monitors and the authenticated readiness monitor are "to create by hand" in `jobs-and-monitoring.md`; no doc says they exist. `scripts/check-readiness.mjs` needs `HEALTH_READINESS_SECRET` and `--base-url`; **not run** by this audit (no secret). `scripts/launch-check.mjs` only inspects the local process environment, so it proves nothing about production; not run. Hobby log retention is short (`GO_LIVE_RUNBOOK_2026-10-30.md`). | **Owner:** create a free UptimeRobot/Better Stack monitor on `/`, `/pricing`, a real profile, and readiness with the bearer header; confirm GitHub failure emails reach you; optionally create a Sentry project and set `SENTRY_DSN`. |
| G10 | **Performance** | DONE | Lead-reported: homepage JS 204,707 gzip bytes vs cap 209,647 at `0d756d5` (headroom 4,940 bytes, 2.4%). Cap and method: `scripts/home-budget.mjs`, `scripts/measure-home.mjs`, `AGENTS.md`. Docs note the 256 `@font-face` rules on profile and Studio pages (about 10 KB gzip) and cold `/studio?new=1` of about 9 s (`HANDOFF_2026-11-01_session6_final.md`, `HANDOFF_2026-11-01_session7.md`). Field vitals are sampled at 10% (`VITALS_SAMPLE_RATE`) and logged only; no dashboard. | None. Watch the headroom: the next homepage change may exceed the cap. |
| G11 | **Accessibility** | PARTIAL | Automated and emulation checks per D3. Contrast checks exist (`src/lib/studio/contrast.ts`, `colorContrast.ts`; tests listed in `tests/`) but **do not cover** link-label-on-button colour or social icons (section 4, K3). Keyboard and focus: native dialogs with Esc and focus return verified on production 31 Oct (`HANDOFF_2026-10-31_session5.md`). No screen-reader or real-device run (D3). Two `<main id="main-content">` after client navigation was reported 31 Oct, not recorded as fixed. | Accepted (D3). Results to be filled in section 7. |
| G12 | **Security** | PARTIAL | Headers seen live: CSP, HSTS, X-Frame-Options DENY (`next.config.ts`, `tests/http-security.test.cjs`). CSP allows `unsafe-inline` (Next.js constraint, accepted). Per-action auth rate limits and a lead limiter are built and were verified on production 31 Oct. Secrets are in Vercel env, never in the repo (`.env.example` lists names only). `scripts/rls-check.mjs` needs `RLS_TEST_USER_A/B_*` credentials, **skips and exits 0 when they are unset** (`scripts/rls-check/lib/gate.mjs`), so a pass can mean "skipped"; the last executed live permission check was 21 Oct on the drill project (`docs/SESSION.md`). Supabase advisors on 30 Oct: leaked-password protection off (needs Pro), 14 SECURITY DEFINER functions executable by anon/authenticated, 4 anon ones documented as intended, 10 authenticated ones flagged for owner review (`GO_LIVE_RUNBOOK_2026-10-30.md`); not re-run since. Dependabot PR #25 is held by design. | **Owner/lead:** run `get_advisors` again and decide on the 10 authenticated SECURITY DEFINER functions; run `npm run rls:check` with two throwaway test users against the drill project (not production data) and record that it executed, not skipped. |
| G13 | **Analytics and privacy** | DONE (off by decision) | `FLOUGHT_ANALYTICS_ENABLED` is not set (Doc, `HANDOFF_2026-10-30_session4.md`); `/api/track` returns 204 while off (PR #40). Privacy page text adapts to the flag (`src/app/privacy/page.tsx` mentions traffic analytics and creator pixels). Funnel counters are cookieless and anonymous (`jobs-and-monitoring.md`). Creator pixels (Meta, GA4, TikTok) load only on pages whose owner set tracking IDs. | Decide whether to enable analytics; if yes, re-read the Privacy text first. |
| G14 | **Support and contact path** | DONE | `support@flought.com` forwards to the owner's Gmail (tested 31 Oct, `HANDOFF_2026-10-31_session5.md`); shown on every legal page via `LegalContact`. Refund process: `refund-process.md`. Gap: the address is in page body, not in the footer component (`Footer.tsx` has no contact link). `notices@mail.flought.com` is send-only. | Optional: add a "Contact" link in the footer. Decide who answers `support@` and how fast. |
| G15 | **Content: templates and AI imagery** | DONE | 20 templates in `src/lib/templates/catalog.ts` (20 `id:` entries); `/templates` 200 (seen live); sitemap lists 15 URLs; `qa-` handles are excluded from the sitemap (`HANDOFF_2026-11-01_upgrade.md`). AI image disclosure: Terms only (D2). `robots.txt` blocks `/api/`, `/studio`, `/account`, `/analytics`. | None beyond D2. |
| G16 | **Quality gates (code)** | DONE (Lead-reported) | See section 7. | None. |
| G17 | **QA data cleanup** | OPEN | D6. | Lead executes after final QA. |

---

## 4. Known issues and deferred items

| # | Item | Impact | Path |
|---|---|---|---|
| K1 | **Unlimited fonts beyond the 47** (11 core + 36 extended). | None at launch; "unlimited" is aspirational. Needs an owner decision: Google Fonts by name or uploads, with security, licensing and caching trade-offs. | Decide, then build. Source: `HANDOFF_2026-11-01_session7.md` item 5. |
| K2 | **Stale "browser draft available" notice survives a save.** `useStudioProfileSave.ts:87/97`, `openDraft.ts:58-75`, `StudioPageChrome.tsx:64`: after a save `state.recovery` is not cleared, so "Review browser draft" could load a stale draft over the saved version. Cannot start in a normal single-tab flow. | Low, edge case; data-loss shape if hit. | Fixing means a save-logic change, which the owner excluded. Ask before changing. |
| K3 | **Contrast checks do not cover link-label-on-button colour or social icons.** | A creator can pick colours that fail contrast on those two elements without Studio warning. | **Fix path:** extend the contrast model in `src/lib/studio/contrast.ts` and `colorContrast.ts` so the checked pairs include (link label colour, button colour) and (social icon colour, background), surface them through the existing contrast badge in the colour popover ("Fix for me" already changes lightness only), and add cases to the existing contrast tests. Presentation-only; no engine hash change. |
| K4 | **"Example" title for pasted URLs** (reported at `src/lib/studio/smartAdd.ts:60`). Current line 60 sits in `humaniseHost`, which derives a title from the hostname (for example `example.com` becomes "Example"). Not reproduced in this audit. | Cosmetic; a pasted link gets a placeholder-like title. | Studio behaviour, not changed. |
| K5 | Plan chip says "Free" (D8). | Wording inconsistency with `PRICING.md`. | Rename to "Not on Pro" / "Trial ended"; align the four other places. |
| K6 | Trial wording: `/pricing` says "14 days free, no card"; Settings line says "A card is charged when you continue to checkout" (`HANDOFF_2026-10-31_session5.md` small defects, not recorded as fixed). Tax: pricing copy now says tax is added at checkout (seen live). | Possible customer confusion; relates to D5. | Owner decision on copy. |
| K7 | Early-price places: opening a checkout appeared to hold a place (100 to 99) on 31 Oct; abandoned sessions should release after 60 minutes (`billing.md`). Not re-confirmed. | Could hide places. | Watch `earlyRemaining` for an hour after an abandoned checkout. |
| K8 | Public creator pages have no Terms, Privacy or report link, only "Made with Flought". | Abuse-reporting discoverability. `/terms/copyright` exists. | Optional footer links (needs engine change; frozen hashes apply). |
| K9 | `PRICING.md` lists "One custom domain" under Pro, but the Pro feature list on `/pricing` (`PRO_FEATURES` in `catalog.ts`) omits it, and Cloudflare for SaaS env vars were documented as unset. | Do not advertise custom domains until verified. | Verify or remove from PRICING.md. |
| K10 | Reserved-handle and misc small defects from `HANDOFF_2026-10-31_session5.md` (signed-out Pricing click drops the plan, wrong-password hint wording, no confirmation after reset, `support@` not in `<footer>`). | Minor. | Backlog. |
| K11 | Studio writer compatibility: `MIN_WRITER_VERSION=2` in production; never lower it (`AGENTS.md`). A stored layout that fails validation opens without its layout and cannot be rolled back by the user. | Known accepted gap. | None. |
| K12 | Between 1024 and 1099 px the dock shows but Preview does nothing (pre-existing, small). | Minor. | `HANDOFF_2026-11-01_session7.md` item 3. |

---

## 5. Owner action list, in order

Time and cost are given only where a repo doc states them. "Verify" gives a command that proves the step from outside.

**Before any outside customer pays**

1. **Confirm Dodo is correct and live.** Dodo dashboard: mode Live; products $6/month, $48/year, $36/year (USD, no trial period, no discount); webhook `https://flought.com/api/webhooks/dodo`; payout and business verification complete (`owner-checklist-2026-10-24.md` item 2). Status: payment worked on 31 Oct (Doc); everything else Owner to confirm. *Verify:* `curl -s -o /dev/null -w '%{http_code}\n' https://flought.com/api/billing/status` returns 401 (route alive); a signed-in test checkout reaches the hosted page.
2. **Vercel Pro upgrade** (about $20/month, `DECISIONS_2026-10-24.md` #8). **NOT DONE / owner to confirm.** The repo contains no Vercel upgrade procedure; the generic path is Vercel dashboard, team, Billing, switch plan to Pro, then redeploy is not required. Status: Unverified. *Verify:* Vercel dashboard shows plan "Pro". There is no public command that proves the plan; the lead may check the team plan through the Vercel API with the owner's approval. Hobby is non-commercial, so real customers should not pay until this is done.
3. **Apex serves the app, `www` redirects.** `dns-proposals-2026-10-24.md` Proposal A, in its documented order: (a) Worker `flought-jobs` target to the apex first; (b) Vercel `NEXT_PUBLIC_SITE_URL=https://flought.com` and Supabase Site URL/redirect allow-list to the apex; (c) Vercel Domains: apex primary, `www` redirects 308; (d) Dodo webhook/return URLs to the apex. **State: appears DONE** (the redirect is live). *Verify:* `curl -sI https://www.flought.com | grep -i "^HTTP\|^location"` returns `308` and `location: https://flought.com/` (observed 2 Nov); `curl -sI http://flought.com/` returns 308 to https. Remaining unverified parts: (a) Worker target, (b) Supabase redirect list, (d) Dodo URLs.
4. **Cloudflare Worker `flought-jobs`.** Confirm cron triggers on `/api/jobs/mail` and `/api/billing/reconcile`, host `https://flought.com`, secrets set. *Verify:* Cloudflare dashboard, Workers, last invocation succeeded; Vercel runtime logs show `POST /api/billing/reconcile 200` every few minutes. Anonymous POST must return 401 (covered hourly by `.github/workflows/uptime.yml`).
5. **Supabase dashboard (Authentication).** Site URL `https://flought.com`; Redirect URLs exactly `https://flought.com/auth/callback`, `https://flought.com/account/confirm`, `https://flought.com/account/reset`; confirm ON, auto-confirm OFF, anonymous sign-ins OFF, manual linking OFF (`HANDOFF_2026-10-31_session5.md` item 3; `auth-settings.example.json`). *Verify:* request a password reset for a test account and confirm the email link host is `flought.com`.
6. **First backup.** Set `FLOUGHT_DB_URL` (user environment variable, never in the repo); `node scripts/backup-db.mjs --check`; `node scripts/backup-db.mjs`; same for `node scripts/backup-storage.mjs --check` and run (needs `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` on your machine); schedule weekly with the `schtasks` commands in `backups.md`. *Verify:* a `flought-<timestamp>.dump` file exists; `schtasks /Query /TN "Flought weekly backup" /V /FO LIST` shows Last Result 0. Then restore once into `flought-restore-drill` with `pg_restore --no-owner --dbname <drill url> <file>` and fill RPO/RTO in `backup-restore.md`.
7. **Read `private.runtime_config.trials_enabled`** (G6c) and decide that it matches the public trial copy.

**Soon after**

8. Put the Dodo cancel screenshot in `docs/operations/evidence/` (D1). Decide whether to refund the $7.08 test payment. Watch that subscription turn `cancelled` on its billing date (30 Nov / 1 Dec 2026).
9. Read SonarCloud Background Tasks for pull request 63 and for `main` (G2a).
10. Create external uptime monitors and optionally Sentry (G9).
11. Try one Google sign-in on production (G5).
12. Re-run Supabase advisors and review the 10 authenticated SECURITY DEFINER functions (G12).
13. Answer the pricing/trial question in D5 and the copy question in K6.
14. Authorise the lead to delete QA data (D6): accounts `junaidk5610+flt-t6a`, `+flt-authcheck-20261031`, `+flt-qa-20261101`; pages `qa-t6a-persona`, `qa-s7-studio`; also their storage avatar files (orphaned; `HANDOFF_2026-10-31_session5.md`). The four original accounts (`junaid557722@gmail.com`, `junaidk5610@gmail.com`, `sign-in-check@flought.com`, `ui-review-20261020@example.test`) must not be touched. Checklist: [ ] list rows first (read-only select) [ ] owner says go [ ] delete profiles then `auth.users` rows [ ] confirm user count dropped by exactly the number deleted [ ] `curl -s -o /dev/null -w '%{http_code}' https://flought.com/qa-s7-studio` returns 404 [ ] remove storage files.

**At about 10 paying customers:** Supabase Pro ($25/month, automatic backups, leaked-password protection).

---

## 6. Rollback and incident quick reference

**Roll back the app (Vercel).** Vercel dashboard, Project `flought`, Deployments, pick the previous Ready production deployment, Promote / Instant Rollback (`production-rollout-2026-10-24.md`, Rollback section). CLI: `vercel ls` then `vercel rollback <deployment-url>` from `E:\17-10 something` (linked project). Caution from the runbooks: do not roll back to a build that predates a database change it needs (for example the 30 Oct auth upgrade); and **never lower `MIN_WRITER_VERSION`** while freeform pages exist (`AGENTS.md`).

**Disable money.** In Vercel Production env set `LIVE_CHECKOUT_ENABLED=false` (the pricing page then shows no purchase button, `production-rollout-2026-10-24.md` Money rollback), or `DODO_CHECKOUT_ENABLED=false`; redeploy (`vercel redeploy <url>`). Because `trialsOpen()` equals `liveCheckoutOpen()` in `src/lib/server/entitlements.ts`, turning any of the three flags off also switches the public copy and free limits back to the pre-trial values (15 links, 25 subscribers) and static audience pages need a rebuild (`AGENTS.md`). The DB flag `private.runtime_config.trials_enabled` stops new trials when set to false; existing trial rows are not removed.

**Disable the builder.** `BUILDER_LAYOUT_WRITES_ENABLED=false` and redeploy; saved freeform pages stay readable (`.env.example`, `GO_LIVE_RUNBOOK_2026-10-30.md`).

**Maintenance / write freeze.** `FLOUGHT_WRITE_MAINTENANCE=true` and restart; writes return 503 (`deployment.md`).

**Restore the database.** Latest `flought-*.dump` (once backups exist, G8): `pg_restore --no-owner --dbname <empty target> <file>` into an empty Supabase project, never over production without the owner (`backups.md`); storage: re-upload to bucket `profile-media` at the same object paths. For a bad migration, only function definitions from 24 Oct are snapshotted (`docs/operations/rollback/production-function-snapshot-2026-10-24.sql`); for later migrations, write the reverse by hand and prefer roll-forward. SQL is additive for the builder migrations.

**Billing incident.** The reconcile response returns 503 with `attentionRequired: true` and counters `deadEvents`, `overdueEvents`, `uncertainCheckouts`, `unresolvedEvents`, `founderUnassigned`; actions per counter are in `jobs-and-monitoring.md`. Refunds: Dodo dashboard, within 30 days (`refund-process.md`).

**Mail.** If sign-up mail stops: check the Worker, Resend dashboard for `mail.flought.com`, then Vercel logs for the `code`/`status` log line (`HANDOFF_2026-10-30_session4.md` backlog 1).

---

## 7. Verification log

| Date | What | Result | Evidence |
|---|---|---|---|
| 2026-11-02 | `npm test` at `0d756d5` | 1561 tests pass | Lead-reported, not re-run by this audit |
| 2026-11-02 | `npm run typecheck` | pass | Lead-reported |
| 2026-11-02 | `npm run lint` | pass | Lead-reported |
| 2026-11-02 | `npm run build` | OK | Lead-reported |
| 2026-11-02 | Homepage JS | 204,707 gzip bytes vs cap 209,647 | Lead-reported (`scripts/home-budget.mjs`) |
| 2026-11-02 | CI on PR branch `c8948ca` | success; `949cd7b` cancelled (superseded) | `gh run list` seen by auditor |
| 2026-11-02 | PR #63 checks | Typecheck/lint/test SUCCESS; SonarCloud CANCELLED | `gh pr view 63` seen by auditor |
| 2026-11-02 | SonarCloud on `main` `e548e6e` (2026-11-01T16:23Z) | cancelled | Lead-reported |
| 2026-11-02 | Uptime workflow, last 3 runs | success | `gh run list --workflow=uptime.yml` |
| 2026-11-02 | `https://flought.com/` | 200, Vercel, CSP, HSTS `max-age=63072000` | curl HEAD |
| 2026-11-02 | `https://www.flought.com` | 308 to `https://flought.com/` | curl HEAD |
| 2026-11-02 | `http://flought.com/` | 308 to https | curl HEAD |
| 2026-11-02 | `/api/health`, `/pricing`, `/templates`, `/terms`, `/privacy`, `/terms/refunds`, `/terms/acceptable-use`, `/terms/copyright`, `/privacy/cookies` | all 200 | curl HEAD |
| 2026-11-02 | `/api/billing/status` unauthenticated | 401 (expected) | curl |
| 2026-11-02 | `/pricing` copy | trial, "no card", early-price line, tax note, meta "Free includes up to 5 links" | curl GET |
| 2026-11-02 | `/qa-s7-studio` | 200 (QA page still public) | curl HEAD |
| 2026-11-02 | `robots.txt`, `sitemap.xml` | present, 15 URLs | curl |
| 2026-11-02 | `scripts/launch-check.mjs` | **not run**: reads only local env, proves nothing about production | script read |
| 2026-11-02 | `scripts/check-readiness.mjs` | **not run**: needs `HEALTH_READINESS_SECRET` which the auditor does not have | script read |
| 2026-11-02 | `npm run rls:check` | **not run**: needs test-user credentials; skips with exit 0 when unset | script read |
| 2026-10-31 | Real live payment ($7.08), app cancel, full auth journey on production | passed | `HANDOFF_2026-10-31_session5.md` |
| 2026-10-31 | Mail auth DKIM/SPF/DMARC | pass | same file |
| 2026-10-31 | Playwright production checks of Studio toolbar, dialogs, lead limiter, redirects | passed | same file |
| 2026-11-01 | PR #61 production check at 320/375/430/768/1440 | no overflow or console errors | `HANDOFF_2026-11-01_session7.md` |

### Production QA results (placeholder; the lead fills this in)

| Area | Method | Viewports / tools | Result | Evidence |
|---|---|---|---|---|
| Landing, pricing, templates | Playwright emulation | 320 / 375 / 430 / 768 / 1440 | _to fill_ | _to fill_ |
| Studio (signed in), publish flow | Playwright emulation | same | _to fill_ | _to fill_ |
| Public profile pages (several templates) | Playwright emulation | same | _to fill_ | _to fill_ |
| Automated a11y (axe or equivalent) | automated | all key routes | _to fill_ | _to fill_ |
| Keyboard-only pass | manual | Studio, dialogs, colour popover, sign-in | _to fill_ | _to fill_ |
| Photo upload / crop | emulated file input (no real device camera roll) | desktop + phone emulation | _to fill_ | _to fill_ |
| Real device, screen reader | **NOT DONE (owner-accepted, D3)** | n/a | n/a | n/a |

---

## 8. Documentation map

Authoritative source per topic, and docs that are stale or contradict current state, with a proposed one-line "superseded by" note. This audit edited none of them.

| Topic | Authoritative now | Notes |
|---|---|---|
| Go-live state, gates, owner actions | **This file** | |
| Owner decisions | `docs/DECISIONS_2026-10-24.md` plus section 2 of this file | Decisions #5 (legal review) and #8 (stay on Hobby) are changed by D2 and D4. |
| Prices, trial, what stays after the trial | `docs/PRICING.md` and `src/lib/pricing/catalog.ts` | Chip label "Free" and a custom-domain mention conflict (D8, K9). |
| Billing internals, API contracts | `docs/operations/billing.md` | Banner says superseded for flags; body is still accurate for contracts. |
| Auth rollout and settings | `docs/operations/authentication-upgrade.md`, `auth-settings.example.json` | |
| Jobs, readiness, monitors | `docs/operations/jobs-and-monitoring.md` | Its "What is running" section (21 Oct) is stale, see below. |
| Backups, restore | `docs/operations/backups.md`, `backup-restore.md` | `backup-restore.md` migration list is the 21 Oct batch and RPO/RTO are TBD. |
| Refunds | `docs/operations/refund-process.md` | Says legal review "not commissioned": now an accepted decision (D2). |
| Current session history | `docs/HANDOFF_2026-11-01_session7.md`, `..._session6_final.md`, `HANDOFF_2026-10-31_session5.md`, `HANDOFF_2026-10-30_session4.md` | Session 7 and 5 win over 4 and 6 where they differ. |

**Stale or contradictory docs, with proposed notes**

| Doc | Problem | Proposed one-line note |
|---|---|---|
| `docs/operations/accounts-and-launch.md` | Banner exists, but the body still describes auto-confirmed sign-up (`email_confirm: true`), `www` as canonical, checkout off and password-only sign-in. All false now. | "Superseded by `authentication-upgrade.md` (auth), `HANDOFF_2026-10-31_session5.md` (state) and `PRODUCTION_READINESS_2026-11-02.md` (go-live)." |
| `docs/operations/jobs-and-monitoring.md` ("What is running", 21 Oct) | Says billing reconcile is not scheduled, Worker posts to `www`, checkout off. Contradicts the archived 26 Oct handoff (reconcile and apex). | "Section 'What is running' superseded: see gate G6a in `PRODUCTION_READINESS_2026-11-02.md`." |
| `docs/operations/deployment.md` line 3 | "Keep checkout and `FLOUGHT_PRO_READY` off" and "pending authentication upgrade". | "Superseded: checkout is on and the auth upgrade shipped 30 Oct." |
| `docs/operations/owner-checklist-2026-10-24.md`, `production-rollout-2026-10-24.md`, `dns-proposals-2026-10-24.md` | Banners already say superseded (30 Oct). Banners point to session 4 only, which itself is superseded in parts. | Add "Latest: `PRODUCTION_READINESS_2026-11-02.md`." |
| `docs/operations/domains.md` | Uses "Free pages", says checkout stays off; custom domains "off until Pro is sold" (Pro is now sold). | "Custom domains remain unverified; see K9." |
| `docs/codex/layout-commerce/PRODUCTION_READINESS_2026-10-29.md` | Declares not production ready, checkout closed, staging missing. Similar name to this file. | "Historical, superseded by `docs/PRODUCTION_READINESS_2026-11-02.md`." |
| `docs/codex/layout-commerce/GO_LIVE_RUNBOOK_2026-10-30.md` | Lists the legal review as owner-only before paid checkout and a release order already carried out. | "Carried out; legal review waived by owner 2026-11-02." |
| `docs/SESSION.md`, `docs/CONTINUE_PROMPT.md` | `CONTINUE_PROMPT.md` points to `SESSION.md` as the current status; `SESSION.md` (20 to 21 Oct) says checkout off and reconcile unscheduled. | "Historical. Current status: latest `docs/HANDOFF_*` and `PRODUCTION_READINESS_2026-11-02.md`." |
| `docs/HANDOFF_2026-11-01_session7.md` | Says branch `feat/studio-inspector` has no PR and 1541 tests. PR #63 merged (`0d756d5`), 1561 tests. | "PR #63 merged 2 Nov; items 1 and 2 done." |
| `docs/HANDOFF_2026-11-01_session6.md`, `HANDOFF_2026-11-01_upgrade.md` | Already marked history or superseded in their own text. | none needed |
| `docs/legal/DRAFT_commerce_2026-10.md` | A draft, with open legal sign-off questions, while live Terms already carry affiliate wording. | "Draft; live wording is in `src/app/terms/**`; legal review waived (D2)." |

---

## 9. Contradictions found between documents (and with the live site)

1. **Billing reconcile scheduled or not:** `jobs-and-monitoring.md` and `docs/SESSION.md` say unscheduled; `docs/archive/.../HANDOFF_2026-10-26_session2.md` says the Worker posts it.
2. **Google sign-in:** `accounts-and-launch.md` banner and `HANDOFF_2026-10-30_session4.md` say `FLOUGHT_GOOGLE_AUTH_ENABLED` is not set; `HANDOFF_2026-11-01_upgrade.md` says it was enabled 1 Nov.
3. **Dodo cancel "never documented" (owner, 2 Nov)** versus `HANDOFF_2026-10-31_session5.md`, which does record an in-app cancel with Dodo's confirmation email. The screenshot is the missing part.
4. **Vercel plan:** `DECISIONS_2026-10-24.md` #8 and `PRICING.md` (Hobby until first paid) versus the owner's 2 Nov statement (checkout requires Pro) versus checkout already being live on a possibly-Hobby project.
5. **Legal review:** `DECISIONS_2026-10-24.md` #5, `GO_LIVE_RUNBOOK_2026-10-30.md` and `refund-process.md` expect a fixed-fee review; owner waived it on 2 Nov.
6. **"No permanent Free plan"** (`PRICING.md`) versus the "Free" label in the Studio chip, pricing meta description, audience pages, gift and admin views.
7. **Visible AI-image disclosure** required by Decision 5 / master plan versus Terms-only sentence in code.
8. **Trial vs card wording:** `/pricing` "no card" versus Settings "A card is charged when you continue to checkout" (`HANDOFF_2026-10-31_session5.md`).
9. **Custom domain:** listed as Pro in `PRICING.md`, absent from the Pro feature list in `catalog.ts` and on `/pricing`.
10. **Apex versus www:** the owner's brief asked to treat the apex switch as NOT DONE unless proved; it is proved (308 from `www` to apex, observed 2 Nov), while `accounts-and-launch.md` body, `jobs-and-monitoring.md` and `deployment.md` still describe `www` as live.
11. **Worker target:** `jobs-and-monitoring.md` records `https://www.flought.com/api/jobs/mail`; `www` now redirects, which drops the Authorization header (`dns-proposals-2026-10-24.md`). The archived handoff says the Worker was later repointed to the apex. Needs a look in Cloudflare.
12. **Resend domain:** `PRODUCTION_READINESS_2026-10-29.md` says Resend listed `flought.com` but not `mail.flought.com`; `HANDOFF_2026-10-31_session5.md` says `mail.flought.com` is verified with DKIM, SPF and DMARC passing. The later record is taken as current.
