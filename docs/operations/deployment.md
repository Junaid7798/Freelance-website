# Local implementation and production deployment

`accounts-and-launch.md` records earlier production decisions and should not be treated as the current authentication cutover procedure. For the pending authentication upgrade, follow `authentication-upgrade.md` and the current release-readiness record. A dedicated Supabase staging project is still required before rollout. Keep checkout and `FLOUGHT_PRO_READY` off until their separate release gates pass.

## Local verification

```powershell
rtk proxy npm test
rtk proxy npm run typecheck
rtk proxy npm run lint
rtk proxy npm run build
rtk proxy npm start
```

Use the npm entry points so the installed Tailwind compiler generates global CSS. Edit `src/styles/globals.css`; the application stylesheet is generated. Never delete `.data` to clear a build.

## Environment preparation

- Select the Node 24 compute host, region and spend before provisioning. Cloudflare supplies DNS/TLS/proxy behavior; Supabase is not the Next.js compute host.
- Configure separate staging/production Supabase projects and scoped credentials using `.env.local` locally and the host's secret store remotely. `.env.example` records names only.
- Rehearse SQL migrations on an isolated project and execute the ownership/RLS/storage/concurrency matrix in `supabase-schema.md`. The authentication cutover requires a pause between foundation and gate migrations for the reviewed legacy-account cohort; never apply the entire set unattended. Follow `authentication-upgrade.md` for the exact sequence. Static source tests do not prove database behavior.
- The pending authentication upgrade requires proof of email ownership; it must not use auto-confirmed signup. Test confirmation and recovery through the application's Resend transport and unconfirmed-account resend through Supabase SMTP on staging. Keep Google disabled until the documented legacy-account and identity-collision gates pass. Session checks stay on the server.
- Set `FLOUGHT_DATA_BACKEND=supabase` only after migration/recovery tests pass. Missing/invalid configuration must fail explicitly; an outage must never select empty local storage.
- Keep billing, live tracking and real audits disabled until their own service gates are ready. Choose Dodo test mode explicitly and use a separate staging database; never mix test receipts into production entitlements.
- Set `FLOUGHT_ADMIN_USER_IDS` (server-only) to a comma-separated list of Supabase auth user ids, not email addresses, to open the admin panel and the gift-code and funnel routes to those accounts. Leave it empty or unset and admin stays closed. `FLOUGHT_ADMIN_EMAILS` is ignored.

## Health and monitoring

`GET /api/health` reports generic liveness only. `GET /api/health/ready` requires a bearer token matching `HEALTH_READINESS_SECRET` (at least 32 characters) and checks the selected publication repository. Keep that token in the monitor secret store, not a URL. A missing token/configuration or dependency failure is not readiness.

Monitor failed saves/auth callbacks, private-access denials, database/storage capacity, failed job deliveries, domain verification and billing inbox lag. Redact cookies, keys, subscriber addresses, provider payloads and full URL queries. Protect worker endpoints with their own scoped scheduler secrets.

## HTTPS and cache boundaries

Use Cloudflare Full (strict) with a matching valid origin certificate and trusted ingress. Strip or overwrite forwarded host/country headers at that boundary. A custom hostname selects only a verified public tenant; it never authorizes account access.

Bypass shared caching for account/auth/Studio, profiles API, subscribers, billing, private uploads and all cookie-setting responses. New unpublished media uses `private, no-store`; public media is exposed only through a publication reference. Start dynamic public pages/metadata uncached and add CDN caching only after invalidation/tenant-key tests.

## Cutover

1. Finish a full backup/restore rehearsal and an owner-account claim rehearsal. Preserve existing records/appearance and stable uploaded image URLs.
2. Put the source application into `FLOUGHT_WRITE_MAINTENANCE=true`, restart/drain the origin, and verify writes fail with 503. Drain in-flight uploads/subscriber requests before taking the final source snapshot; the environment flag alone does not prove all old instances are stopped.
3. Verify migration record counts, ownership, revisions, publication separation and image hashes, then switch one writer/backend/traffic source.
4. Run the prepared smoke checks. Before accepting any new writes, a failed cutover may return to the untouched old source. After new writes exist, fence and reconcile them before reversal; prefer forward repair when safe reverse mapping is unavailable.
5. Leave legacy `.data` read-only for the agreed rollback window. Confirm launch approval against the concrete staging report before external traffic/DNS cutover.

No live charges, DNS changes or customer email sends are performed by local tests. Physical-device, screen-reader, provider-delivery and real field performance checks remain explicit release evidence, not inferred from a successful build.
