# DNS and domain proposals, 24 October 2026

> **Superseded on 2026-10-30:** Proposal A (make the apex canonical) has been carried out. Production serves the app on `https://flought.com` and `www.flought.com` redirects (308) to it, so the apex is no longer "unchanged" and the table under "What is live today" describes 24 October only. The rest of this document is kept as history; further DNS work (DMARC, Resend DKIM) is tracked in `docs/HANDOFF_2026-10-30_session4.md`. Other production facts: production serves the app on the apex `https://flought.com` and `www.flought.com` redirects (308) to it; Supabase production has every migration through `20261031000200`, including the renewal migrations `20261025000100` and `20261025000200`; the production Vercel environment has `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED` and `LIVE_CHECKOUT_ENABLED` all `true` (paid checkout is on) and `DODO_PAYOUT_COUNTRY` set; the authentication cutover was seeded and finalized for 4 test accounts; there are no real users yet.

Nothing here has been applied. Each change needs the owner's OK first. Observations were made read-only on 24 October 2026 with public DNS lookups and plain HTTP requests.

## What is live today

| Check | Result |
| --- | --- |
| Name servers | `lily.ns.cloudflare.com`, `peyton.ns.cloudflare.com` (Cloudflare zone) |
| `flought.com` A | `216.198.79.1`, `64.29.17.1` (Vercel addresses), TTL 60, not proxied |
| `https://flought.com/` | Vercel answers `307` with `Location: https://www.flought.com/` |
| `http://flought.com/` | Vercel answers `308` to `https://flought.com/` |
| `www.flought.com` | Proxied through Cloudflare, answers `200` with the app |
| `_dmarc.flought.com` TXT | does not exist |
| `send.flought.com` | SPF `v=spf1 include:amazonses.com ~all` and MX `feedback-smtp.us-east-1.amazonses.com` (Resend return path) |
| `resend._domainkey.flought.com` | DKIM public key present |
| `flought.com` MX and TXT | none |

So the apex already points at Vercel. What is missing is only the direction of the redirect: today the apex redirects to `www`; the decision is the reverse.

## Proposal A: make `flought.com` the canonical address (no DNS record changes)

The public address is `flought.com/{handle}` (decision 4). This needs configuration, not new DNS records:

1. **Vercel project, Domains:** set `flought.com` as the primary domain with no redirect, and set `www.flought.com` to redirect to `flought.com` (permanent, 308). The `www` CNAME to `cname.vercel-dns.com` stays as it is so the redirect keeps working.
2. **Vercel environment (Production):** `NEXT_PUBLIC_SITE_URL=https://flought.com`. This drives canonical URLs, the sitemap, robots, Open Graph and the checkout return address.
3. **Supabase Auth, URL configuration:** add `https://flought.com/auth/callback` to the redirect allow-list and change the Site URL to `https://flought.com`. Keep the `www` entry until the redirect has been live for a while.
4. **Cloudflare Worker `flought-jobs`:** change its target from `https://www.flought.com/api/jobs/mail` to `https://flought.com/api/jobs/mail` **before** step 1. A `fetch` that follows a redirect to another origin drops the `Authorization` header, so the mail job would fail with 401 once `www` redirects.
5. **Dodo:** set the webhook endpoint and any return or success URL to the apex (`/api/webhooks/...`, same path as today). Check this in the Dodo dashboard; I cannot see it.
6. **Resend:** no change (mail is signed by `flought.com` and sent through `send.flought.com`).

Order: 4, then 2 and 3, then 1, then check `https://www.flought.com/` redirects, `https://flought.com/studio` signs in, and one test mail arrives.

Effect on people: browser sessions and the `flought_owner` cookie are scoped to the host, so anyone signed in on `www` signs in again once. There are no real users yet, so the cost is nil today and grows with time.

Optional, later: the apex A records can be replaced by a proxied CNAME to `cname.vercel-dns.com` (Cloudflare flattens it) if Cloudflare-side protection of the apex is wanted. That is not needed for the redirect change and adds a place for errors, so I do not propose it now.

## Proposal B: DMARC

There is no DMARC record, so mail receivers get no policy and the owner gets no reports. The mail that is sent (account and subscriber notices through Resend) is DKIM-signed by `flought.com` and SPF-aligned through `send.flought.com`.

Add one TXT record in the Cloudflare zone:

| Type | Name | Content | TTL |
| --- | --- | --- | --- |
| TXT | `_dmarc` | `v=DMARC1; p=none; adkim=r; aspf=r; rua=mailto:REPORT_ADDRESS` | Auto |

- `p=none` only observes; it cannot make any mail bounce.
- `REPORT_ADDRESS` must be an inbox the owner reads. The apex has no MX, so it cannot be `@flought.com` yet. Either use a personal address, or enable Cloudflare's free DMARC Management (it gives an address to put in `rua` and a readable report page).
- After two to four weeks of clean reports, change `p=none` to `p=quarantine`, and later to `p=reject`. Do not skip the observation step.

Without a report address the record is still valid (`v=DMARC1; p=none`), but then nothing tells the owner whether mail is failing alignment.

## What I cannot check from here

- Vercel project settings, domains and environment variable names (the connector returns 403 until the team access link is approved).
- Supabase Auth URL settings, Dodo webhook and return URLs, and the Worker's configured URL (not readable with the available tools).
- Resend's own view of the domain (the Resend connector needs authorising).
