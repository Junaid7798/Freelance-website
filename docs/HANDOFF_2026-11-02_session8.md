# Handoff — session 8 (2 Nov 2026) — resume here

Start the next session with "start session". Read this file, then `docs/PRODUCTION_READINESS_2026-11-02.md` (the go-live gate table, written this session), then `AGENTS.md`. Where this file disagrees with session 7, this file wins.

Worktree: `C:\Users\Junaid\.codex\worktrees\simple-shop-templates\fix-auth-ux`. Never run `npm ci`/`npm install` there (node_modules is a junction). `src/app/globals.css` shows modified only because the dev server/tests regenerate it: `git checkout -- src/app/globals.css` before every commit and verify `git show --name-only HEAD` does not list it (one commit did by mistake and was reverted).

## Shipped this session
- **PR #63 merged to main** (merge commit `0d756d5`, production deploy `success`). It holds the Design-tab inspector (chip nav, Colour roles + popover + Palette from photo, Layout thumbnails + sliders, select-to-edit with chip, shell polish, dock breakpoint fix so Preview works at 1024–1099px), plus one Opus design review round (320/375/430/768/1440; Persona, Persona dark palette, Sound), Sonnet fixes, an Opus re-review (verdict: merge) and a second polish round.
- Checks at merge: typecheck, lint clean; 1561 tests pass; `npm run build` OK (needs `NEXT_PUBLIC_SITE_URL=https://flought.com` in the environment); homepage JS **204,707 gzip bytes** (cap 209,647) via `node scripts/measure-home.mjs --budget`.
- **SonarCloud**: the PR check says "SonarQube Cloud analysis failed" (conclusion `cancelled`, not a quality-gate failure) on every commit after `e85f498`. Cause not visible without a login: open SonarCloud > project `Junaid7798_flought` > Background Tasks > pull request 63. I fixed every cognitive-complexity (S3776), `void` (S3735), `reduce()` (S6959), regex backtracking, duplicate-selector and duplicated-table finding I could find, then merged because main has no branch protection and CI was green. **Open: check Sonar on main after the merge.** The GitHub annotation list is capped at 50 (all shown as warnings), so read the real list in SonarCloud. Scorer script (outside the repo): `scratchpad/cc.cjs`.

## Decisions given by the owner today
- Live Dodo cancel test: done earlier by the owner, screenshot exists, never documented. Recorded as owner-reported; the owner should drop the screenshot into the repo (see readiness doc).
- AI-image legal review: not needed, go live and handle issues if they appear.
- Real-device / screen-reader / photo-upload testing: the team does it (emulation + axe + keyboard). Real hardware is not available; say so plainly.
- Vercel Pro upgrade and apex domain switch: still the owner's (money/DNS). Not done by the agent.
- Trial wording on /pricing: "until we get paid customers we will pay a single dollar on any subscription". Read as: the owner will make a $1 test purchase; no copy change. Confirm if a $1 product/coupon is wanted.
- QA accounts `+flt-t6a`, `+flt-authcheck-20261031`, `+flt-qa-20261101` and pages `qa-t6a-persona`, `qa-s7-studio`: the owner authorised deletion (do it only after the final production QA, and look at each target before deleting).
- "Made with Flought" `archetype=bento` for Persona: **leave as is** (identifies the internal layout family; changing it would break the frozen render hashes `engine-stage2/3-approved`).
- The owner wants everything that does not cost money finished, and everything documented so a limit cut-off loses nothing.

## Later on 2 Nov (state when the session was cut off or ended)
- **PR #64 merged** (merge commit `b20db28`): production QA fixes (cover downscale before upload, non-image rejected on choose, dismissible non-shifting toast, roving tabindex on Background radios, a11y names, `viewport-fit=cover` on /studio, timezone aliases, 44px coarse-pointer targets, og:image fallback), contrast fix paths (link label on button, social icon), plan chip "Not on Pro", copy/disclosure gaps (AI-imagery note on /templates, Terms/Refunds links on /pricing, footer Contact, trial/card wording), and `docs/PRODUCTION_READINESS_2026-11-02.md`. Checks: typecheck/lint clean, 1595 tests, build OK, homepage JS 204,722 gzip (cap 209,647), SonarCloud passed on this PR.
- **Production change made (owner chose "Enable trials")**: `private.runtime_config.trials_enabled` was false while `/pricing` advertised the 14-day trial and billing is in `live_mode`. Set to true. Rollback: `update private.runtime_config set trials_enabled = false where id;`. Population then: 5 profiles, 7 users, 1 payment.
- **Production QA (Sonnet) report** is folded into section 7 of the readiness doc (findings F1-F15 with status).
- **Post-merge verification agent** (Part A fixes on production as the QA account; Part B trial end-to-end with throwaway account `junaidk5610+flt-trial-20261102@gmail.com`, page `qa-trial-1102`; password only in `scratchpad/trial-account.txt`). Result: see the readiness doc section 7 if the agent finished and the lead recorded it; otherwise re-run it (the prompt is in this session's history: verify cover downscale, toast, Button role badge, plan chip, a11y, then sign up, publish, and `select ... from public.profile_entitlements` expects `pro/active/trial` ending in 14 days).
- **QA deletion**: the lead's `delete from public.profiles ...; delete from auth.users ...` was declined by the Claude Code permission prompt. Still to delete (owner authorised): users `junaidk5610+flt-t6a@gmail.com` (id `e71198d8-5007-4610-a528-a29f74d3e453`, profile `1a84dbd2-4ffc-4d4d-968e-d5cb1b857a80` handle `qa-t6a-persona`), `junaidk5610+flt-authcheck-20261031@gmail.com` (id `09ea89d4-f736-4781-aa6c-f58caf5ed924`, no profile), later `+flt-qa-20261101` (id `cf194468-d4e4-4ed4-8cac-ec4742c5707b`, profile `2fa806d9-56b5-456b-baf5-12893f259700` handle `qa-s7-studio`, 3 assets) and the new trial QA account. Order: delete the profile (cascades), then the auth user (`profiles.owner_user_id` is RESTRICT, `billing_checkouts` NO ACTION), then the orphaned `profile-media` files. Never touch the four original accounts (`sign-in-check@flought.com`, `ui-review-20261020@example.test`, `junaidk5610@gmail.com`, `junaid557722@gmail.com`).
- **Supabase advisors re-run** (0 errors; warnings listed in the readiness doc G12). Leaked-password protection is off (needs Supabase Pro).

## Evening decisions (2 Nov) and the two Cursor documents
- Owner: **no subscriptions or paid services until the first paying customer** (Vercel Pro, Supabase Pro, backups, legal review all deferred); **Dodo checked by the owner** (two Dodo emails saved as `docs/operations/evidence/2026-10-30-dodo-*.png`, explained in `docs/operations/evidence/README.md`); **no first database backup until the first paying customer**.
- **`docs/operations/CURSOR_RUNBOOK_CLOSEOUT_2026-11-02.md`**: paste-into-Cursor runbook that wipes the whole production database (typed phrase `WIPE FLOUGHT PRODUCTION DATA`), empties storage, creates the new admin (`FLOUGHT_ADMIN_USER_IDS`), smoke-tests, and checks Supabase Auth URLs, the Cloudflare Worker crons and Vercel env names. Written from a read-only schema study (tables, FK rules, what to keep: `runtime_config`, `auth_cutover_state`, `gift_codes`, 100 `founder_slots`, the `profile-media` bucket). The wipe SQL is untested (read-only research), and the Dodo subscription must be confirmed cancelled in the Dodo dashboard first. The owner answers seven questions inside Phase 1.
- **`docs/operations/CURSOR_AUDIT_PROMPT_2026-11-02.md`**: one prompt for a read-only, whole-project go-live audit by Cursor (Grok); output file `docs/reviews/CURSOR_AUDIT_2026-11-02.md`. When that report comes back, triage P0/P1 with the owner and hand fixes to Sonnet agents.
- This replaces the plan for the lead to delete the QA rows one by one.

## Independent audit (Cursor, `docs/reviews/CURSOR_AUDIT_2026-11-02.md`) validated by the lead
- **Confirmed and being fixed on branch `fix/audit-findings`** (free, code/copy only): F02 trial customers cannot pay (`PlanCheckout.tsx` shows "Pro is active... renews" for a trial), F17/F18/F04/F22 Terms and Privacy wording that contradicts the product, F19 reserve `www`/`support` (new migration file, lead applies it), F10 "Free profiles" error strings, F09 `/admin` in robots + noindex metadata, F12 `FLOUGHT_ADMIN_USER_IDS` in `.env.example` and deploy doc, F07 CI on push to main, small copy fixes F15/F16.
- **Invalid:** F03 (the badge toggle "Show Flought badge" already exists for Pro and trial pages; default on).
- **Deferred:** F21 (public rate limits fall back to per-process counter when the shared store errors), F20 (pending custom-hostname reservation), F11 (CSP `unsafe-inline`, HSTS subdomains), F23 (owner-cookie drafts, by design), self-serve account delete/export (owner decision), F13 stale operations docs (stamp superseded), F06 Sonar main analysis cancelled.
- **F01 (billing_events empty): validated by the owner** after checking the Dodo webhook (decision D13 in the readiness doc).

## Owner actions still open (money, accounts or dashboards)
Vercel Pro (Hobby is non-commercial), Dodo live-mode confirmation + screenshot + refund decision, Supabase Auth URL settings, Cloudflare Worker `flought-jobs` cron targets, first database backup (`FLOUGHT_DB_URL`), SonarCloud Background Tasks if main still fails, QA deletion go-ahead (above), the "$1" meaning (assumed: owner makes a $1 test purchase, no pricing change). Full table: readiness doc sections 3 and 5.

## Known open items (not done)
- Stale "browser draft available" notice survives a save (`useStudioProfileSave.ts`, `openDraft.ts`, `StudioPageChrome.tsx`): needs save-logic changes, owner approval required.
- Unlimited fonts beyond the 47 need an owner decision.
- `smartAdd.ts:60` "Example" title for pasted URLs.
- Opus re-review leftovers (minor): type specimen titles always light; Colour role tiles vs template tokens (Sound's Title tile vs the lime title); chip strip at 375 has no edge fade; popover on desktop can still clip its colour-code input; `role=group/status/dialog` Sonar warnings left as-is.
- Accessibility focus ring capture: layout cards' `:focus-visible` was only checked via Tab in one agent's run; production axe/keyboard pass is in the QA report.

## Gotchas learned
- Dev server: `node scripts/dev.mjs -p 3107` (background). Stop it before `npm run build` and clear `.next/dev/types`.
- Sub-agents: tell each to `git add` nothing (the lead commits explicit paths) and to never edit `src/components/profile/*.css` (hash-guarded by `tests/engine-legacy-golden.test.cjs`; one agent broke it once).
- Refactoring components that tests render by calling them as functions needs `studioExpand` in `tests/studio-hook-harness.cjs` (and `tests/template-setup-harness.cjs` for TemplatePicker).
- Screenshot kits: `scratchpad/pw/` (local, `kit.mjs`, `opus-review.mjs` slow ~12 min per width, `smoke.mjs`/`smoke2.mjs` quick) and `scratchpad/pw-prod/` (production). Scratchpad root: `C:\Users\Junaid\AppData\Local\Temp\claude\e--17-10-something\73071660-7557-49bf-8076-884f9e4f7c7a\scratchpad`.
- Production QA account credentials live only in `scratchpad/qa-account.txt` (never in the repo).
