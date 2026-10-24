# Handoff 3, 24 October 2026 (end of build session 3)

Read this first. It supersedes `docs/HANDOFF_2026-10-24_session2.md` for repo state and pending work (that file's sections 3, 5, 6 and 7 are still accurate). `docs/DECISIONS_2026-10-24.md` wins over the master plan.

## 1. State

Branch `fix/lock-public-rpcs`, head `5bf9ff8`, nothing applied to production or the drill project. 517 tests, typecheck, lint, build and `npm run db:test` (9 scenarios) pass. Commits since `3c251b2`:

- `70bdf49` post-trial 5-link limit (migration `…000500`)
- `639fe3d` billing review fixes in `…000400` (it was never applied anywhere, so it was edited in place)
- `2c06efa` public early-places count on `/pricing`, drops `billing_product_cents` (`…000600`)
- `d95259b`, `e89c2ac` docs: DNS and DMARC proposals, billing lifecycle notes, owner checklist
- `b817fe8` funnel counters (`…000800`) and error reporting (`src/instrumentation.ts`, `src/lib/server/errorReport.ts`)
- `d7569e0` production rollout plan
- `5bf9ff8` audience pages, waitlist (`…000700`), privacy notice

Migrations to apply in production, in order: `20261023000100`, `20261024000100`, `…200`, `…300`, `…400`, `…500`, `…600`, `…700`, `…800`. Production is at `20261021220000_enable_analytics`.

Still uncommitted on purpose: `SESSION.md` (this session's entry), the docs and prototypes from earlier sessions, the hero prototype (`LandingHero.tsx`, `HeroStage.tsx`, `hero-stage.css`, still says "Free to start"), and four older modifications that predate these sessions (`src/app/pricing/layout.tsx`, `HandleField.tsx`, `TemplatePicker.tsx`, three test files). Decide their fate before merging; none belongs to this session's work.

## 2. Owner items (all still open)

See `docs/operations/owner-checklist-2026-10-24.md`: Vercel access (fresh link via `authorize_team_access`, or `vercel logout` then `vercel login`), the three Dodo products and live verification, `FLOUGHT_ADMIN_USER_IDS`, Vercel Pro before the first payment, the backup connection string, a refund process. The owner answered that Dodo is not started. `CLAUDE_CODE_SUBAGENT_MODEL=haiku` is already in `~/.claude/settings.json`.

## 3. Proposals awaiting approval

- `docs/operations/production-rollout-2026-10-24.md`: merge, deploy code first, migrations in order, advisors, smoke tests, then the trial and checkout switches as separate approvals. Take a function-definition snapshot before migration 5.
- `docs/operations/dns-proposals-2026-10-24.md`: make the apex canonical (Vercel domain setting, `NEXT_PUBLIC_SITE_URL`, Supabase redirect URL, move the `flought-jobs` Worker to the apex first) and a `p=none` DMARC record that needs a report address.

## 4. Pending work that needs no owner input

- Studio reads the `?audience=` tag and the `published`, `signup_done`, `waitlist_joined` funnel steps (the save RPC would need to return first-publish). Landing and audience-page reporters for `landing_view`, `audience_view`.
- Block profile publishing on a handle reserved in `private.waitlist` by someone else (the page promises it).
- A 7-day renewal reminder email and a two-click cancel screen (promised in the decisions, not built, not stated as facts).
- Whether the post-trial subscriber cap of 5 matches "subscriber list locked".
- Update `DESIGN.md` and the master plan to match the decisions; decide the hero prototype; WebP-convert `docs/prototypes/`.
- Audience page visual polish (hero headlines wrap to four lines on desktop; the visual-makers hero photo is small). These are Phase 4 pages, so judge them with the redesign.
- Then Template Engine v2 and Phases 1 to 8 of the master plan; nothing has started.

## 5. Facts from this session

- Opus review findings 5 to 9 are documented residual risks in `docs/operations/billing.md`, not fixed.
- A second profile of one account cannot open a checkout while another profile of that account has a pending one for the same product under 60 minutes old; this is intended.
- `for` is now a reserved handle (code and SQL).
- `/pricing` is cached for a minute (`cacheLife('minutes')`) and shows the early-places number only when the database answers.
- The audience pages use static routes, not a dynamic segment, because of cacheComponents.
- Rules unchanged: no secrets, no production change without showing it, no Free tier, lifetime or pre-sale, real renderer output only, never kill processes by image name.
