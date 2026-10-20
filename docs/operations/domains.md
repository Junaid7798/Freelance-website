# Custom domains (Cloudflare for SaaS)

Custom hostnames expose **published** profile pages only. They never grant Studio, account, or billing access. Ingress must trust Cloudflare and strip arbitrary `Host` forwarding except through the verified hostname resolver.

## Decision (21 October 2026)

Free pages stay at `flought.com/{handle}`. That address is already live on the free Cloudflare zone and the Vercel Hobby project. Free does not need Cloudflare for SaaS, a custom hostname, or a domain purchase.

Pro includes one custom domain the creator already owns, such as `www.creator.com` instead of `flought.com/creator`. If that name is already registered to someone else, it cannot be used. Cloudflare does not create a taken name. The creator buys an available name from a registrar. That bill is theirs.

Cloudflare for SaaS is available on the free zone. The first 100 custom hostnames are included. Each hostname after that is $0.10 per month. Source: [Cloudflare for SaaS plans](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/plans/), updated 14 August 2026. This feature is not enabled on `flought.com` yet, so no hostname bill exists. A name with `www` is the normal setup. The bare apex (`creator.com` with no `www`) can need a separate Cloudflare option with its own price.

Flought does not add a Vercel, Supabase, or Resend charge for each custom domain. Leave `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ZONE_ID`, and `CLOUDFLARE_CUSTOM_HOSTNAME_TARGET` unset until Pro is ready to sell. Checkout stays off.

## Prerequisites

- Cloudflare zone for the app apex (see `accounts-and-launch.md`).
- **Cloudflare for SaaS** enabled with a fallback origin (CNAME target) such as `customers.flought.com` pointing at the Node origin.
- Paid profile entitlement (Pro) and a **published** page before connect.

## Environment (server only)

| Variable | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | API token with **SSL and Certificates** + **Zone** read/edit on the SaaS zone |
| `CLOUDFLARE_ZONE_ID` | Zone ID for the SaaS zone |
| `CLOUDFLARE_CUSTOM_HOSTNAME_TARGET` | Optional; defaults to `customers.flought.com` (shown to owners as CNAME target) |

When token or zone ID is unset, connect still stores a **pending** row in Supabase but skips external API calls; polling returns 503 until configured.

## Owner flow (API)

1. `POST /api/domains` with `{ username, hostname }` — creates DB row and, when configured, a Cloudflare custom hostname.
2. Response includes `target` for the CNAME and `status: pending`.
3. `GET /api/domains?username=` — returns `verification` (ownership TXT and SSL records) from the last sync.
4. `POST /api/domains` with `{ action: "poll", username }` — refreshes status from Cloudflare (`pending` → `active` / `error`).

Studio surfaces status only where settings already call the domains API; no separate UI ship is required for launch gating.

## Verification

- Unit tests: `tests/domains-cloudflare.test.cjs` (fake provider, no network).
- Staging: connect one owned subdomain, complete DNS, poll until `active`, load public page on the custom host (no session cookies on that host).

## Migration note

Legacy SQLite `custom_hostnames` rows import through `service_upsert_custom_hostname` during `npm run migrate:apply`. Re-run connect in production if provider IDs were not migrated.
