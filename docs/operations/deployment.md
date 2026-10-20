# Local implementation and production deployment

The live site, account creation, password storage, and the reason there is no forgot-password email are recorded in `accounts-and-launch.md`. This file keeps the local checks and the release boundaries. There is still no separate Supabase staging project. Checkout, Flought mail, and `FLOUGHT_PRO_READY` stay off.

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
- Apply the ordered SQL migrations to an isolated project and execute the ownership/RLS/storage/concurrency matrix in `supabase-schema.md`. Static source tests do not prove database behavior.
- Production sign-in is an email and a password. The server creates the Supabase account with the email already confirmed, so no message is sent. A forgot-password email waits until `mail.flought.com` is a verified Resend sender and Supabase SMTP points at it. Do not send Flought mail from `shiprank.online`. Session checks stay on the server. See `accounts-and-launch.md`.
- Set `FLOUGHT_DATA_BACKEND=supabase` only after migration/recovery tests pass. Missing/invalid configuration must fail explicitly; an outage must never select empty local storage.
- Keep billing, live tracking and real audits disabled until their own service gates are ready. Choose Dodo test mode explicitly and use a separate staging database; never mix test receipts into production entitlements.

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
