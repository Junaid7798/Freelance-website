# Go-live runbook — builder release and launch checks (2026-10-30)

Each step that changes a remote system (merge to main, SQL, env, flag) is run only after the owner has seen the exact change and said yes.

## Observed production state (read-only checks, 2026-10-30; items marked CLI came from the Vercel CLI, not the MCP, which returned 403)
- Vercel project `flought`; production deployment aliased to flought.com; hourly Uptime workflow green.
- Production env **switches that are on:** `FLOUGHT_PRO_READY=true`, `DODO_CHECKOUT_ENABLED=true`, `LIVE_CHECKOUT_ENABLED=true`. So paid checkout is already enabled in production; older docs that say otherwise are stale. Preview has all three false.
- **Absent in production (so every builder/commerce-write feature is off):** `LAYOUT_COMMERCE_WRITES_ENABLED`, `BUILDER_LAYOUT_WRITES_ENABLED`, `MIN_WRITER_VERSION`, `FLOUGHT_GOOGLE_AUTH_ENABLED`.
- Supabase `Flought` is healthy. None of the three builder migrations are applied. Newest applied: `20261025000200_renewal_reminders_and_cancel`.
- Apex `flought.com` serves the app; `www` redirects (308) to the apex. HSTS, CSP, X-Frame-Options DENY present. `POST /api/jobs/mail` answers 401 anonymously.
- Supabase advisors: leaked-password protection off (needs Pro); 14 SECURITY DEFINER functions executable by anon/authenticated (4 anon were documented as intended; the 10 authenticated ones need an owner review).
- Not verifiable here: runtime errors (Hobby log retention, MCP 403), production commit SHA.

## Release order (builder)
1. Integration PR `codex/simple-shop-templates` → `main`, all gates green, flag unset. Merge = readers deploy; nothing user-visible changes except the public-page spacing fix.
2. Owner reviews then applies, in order: `20261029000100_builder_layout_reader.sql`, `20261031000100_builder_appearance.sql`, `20261031000200_builder_schema_version.sql`.
3. `node scripts/check-readiness.mjs --base-url https://flought.com --require-builder-schema` must exit 0 with `builderSchemaVersion` 2 (needs `HEALTH_READINESS_SECRET`).
4. Set `LAYOUT_COMMERCE_WRITES_ENABLED=true` and `MIN_WRITER_VERSION=2` (older open Studio tabs must reload).
5. Set `BUILDER_LAYOUT_WRITES_ENABLED=true`. Smoke: new page → switch to freeform → drag → save → publish → reload → public view at 375px.
6. Rollback: `BUILDER_LAYOUT_WRITES_ENABLED=false`. Never lower `MIN_WRITER_VERSION` while freeform pages exist. SQL is additive.

## Owner-only before relying on paid checkout (cannot be completed by code)
- One real live payment, one refund (Dodo dashboard) and one live cancel against a subscription.
- Fixed-fee legal review of Terms, Privacy, AI-image rights and community-design rules.
- Vercel Hobby is non-commercial-only while checkout is live: accept the risk or upgrade.
- Supabase backups: free tier has none; schedule `scripts/backup-db.mjs` and `scripts/backup-storage.mjs` (needs `FLOUGHT_DB_URL`). Supabase Pro also enables leaked-password protection.
- Review the 10 authenticated-executable SECURITY DEFINER functions flagged by the advisors.
- Vercel team access for the MCP (`authorize_team_access`) if MCP-based env/log checks are wanted.

## Known limit after release
A stored page whose layout fails validation opens in Studio without that layout and a notice. Saving replaces the stored layout with what is shown; there is no self-service rollback (F5).
