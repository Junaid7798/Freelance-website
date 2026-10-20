# Flought launch research — 19 October 2026

This note supports the [saved launch plan](2026-10-19-production-launch.md). Research used three GPT-6 Luna agents plus the primary agent's source and official-document checks. It is a planning record, not evidence of deployed integrations. Provider availability, pricing and quotas must be checked again when implementation starts.

## Current source findings

| Area | Confirmed local behavior | Consequence for planning |
| --- | --- | --- |
| Ownership | `src/lib/server/http.ts` hashes a random `flought_owner` cookie; SQLite stores that owner hash | Login alone cannot claim a legacy page |
| Publication | `src/lib/server/profiles.ts` stores private draft and published JSON separately in one SQLite row; revisions detect conflicts | Remote public access must not expose that entire row |
| Subscribers | `src/lib/server/subscribers.ts` persists unique emails with owner-only reads; no cap/mail | Add transactional policy/outbox without losing signups |
| Media | `src/lib/server/assets.ts` stores metadata and `.data/assets/{id}` bytes; URLs are `/api/assets/{id}` | Migrate both data and files; retain stable URL mapping |
| Browser recovery | `src/components/studio/useStudioProfile.ts` and `src/lib/studio/recovery.ts` use browser state/revisions | Unsaved drafts do not become cross-device automatically; scope recovery by account |
| Plans | Save forces Free; import produces a client trial; no entitlement service exists | Derive paid status server-side and replace the trial claim |
| Pricing | Page/catalog aligned to `docs/PRICING.md` ($5.99/$49/$99 founder/$199); checkout not live | Keep previews honest; no live purchases |
| Traffic | `/api/track` acknowledges `persisted: false`; analytics uses labelled fixtures | Build ingestion/aggregation before marketing live metrics |
| Audit | `/api/audit` returns fixed labelled examples | Replace real mode with actual nullable measured results |
| Domains | No verified hostname resolver; `customDomain` is not persisted by profile validation | Keep authoritative host mappings outside client profile JSON |
| Runtime | Next 16.4.2, React 19.3, Node 24+, SQLite/files; Tailwind prebuild | Do not assume Workers or ephemeral files are compatible |

## Official findings and design implications

- Supabase documents cookie-based SSR auth and server identity verification; the plan keeps secret/service keys outside browsers. Public anonymous reads need a separate published projection because RLS controls rows rather than automatically hiding private JSON fields. [SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs), [SSR guidance](https://supabase.com/docs/guides/auth/server-side), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
- Production email sign-in needs custom SMTP; Supabase's default sender is limited to development use. Reuse the chosen mail vendor with a verified auth sender rather than silently depending on demo delivery. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
- Storage supports policy-controlled access. New draft assets should remain private; publish only intended media through stable mappings. Use the Storage API instead of editing its internal metadata schema. The SQLite migration remains project-owned work. [Storage policies](https://supabase.com/docs/guides/storage/security/access-control), [bucket access](https://supabase.com/docs/guides/storage/buckets/fundamentals), [Storage schema](https://supabase.com/docs/guides/storage/schema/design), [database migrations](https://supabase.com/docs/guides/local-development/managing-migrations).
- Next self-hosting supports a Node origin and requires deliberate private caching/proxy handling. Cloudflare's current OpenNext guide recommends a different path for new Workers apps, so this plan does not treat a runtime adapter or framework change as incidental deployment. Keeping the installed Node application is a project-specific recommendation, not a vendor guarantee. [Next self-hosting](https://nextjs.org/docs/app/guides/self-hosting), [current Cloudflare adapter guidance](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/).
- Full (strict) verifies the origin certificate; private responses need explicit shared-cache exclusions through the actual proxy. [Origin TLS](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/), [origin cache control](https://developers.cloudflare.com/cache/concepts/cache-control/).
- Signed Stripe webhook deliveries may repeat or arrive out of order. The plan uses durable receipt, idempotent object effects and reconciliation; billing redirects do not grant access. [Webhooks](https://docs.stripe.com/webhooks), [subscription state](https://docs.stripe.com/billing/subscriptions/webhooks), [API idempotency](https://docs.stripe.com/api/idempotent_requests).
- Dodo is a candidate, not a selected provider. Merchant/product acceptance, jurisdiction and account approval remain execution gates; the plan does not infer eligibility or tax arrangements. [Dodo merchant policy](https://docs.dodopayments.com/miscellaneous/merchant-acceptance).
- Cloudflare custom hostname ownership, certificate status and DNS readiness are separate checks. Use exact verified hostname mappings and revalidation before routing. [SaaS setup](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/getting-started/), [hostname validation](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/hostname-validation/).
- Resend requires a verified sender and retains idempotency keys for 24 hours. A durable outbox handles longer-lived retries; ambiguous sends beyond that window require reconciliation rather than a false exactly-once claim. [Verified domains](https://resend.com/docs/dashboard/domains/introduction), [email idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).
- PSI supplies Lighthouse lab results; its field-data availability is changing. Use a distinct CrUX/first-party field path and keep unavailable data explicit. CrUX covers a rolling 28-day window and can lack low-traffic results. [PSI API](https://developers.google.com/speed/docs/insights/v5/get-started), [CrUX API](https://developer.chrome.com/docs/crux/api).
- Field targets use p75, separately by device: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. They are goals until an adequate sample exists. The installed Next hook reports first-party metrics without requiring an analytics vendor. [Web Vitals](https://web.dev/articles/vitals), [Next reporting hook](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals).
- URL checks must account for private destinations, DNS and redirect changes if the origin fetches targets. The first audit adapter should use a bounded provider request and supported-host policy. [OWASP SSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Automated accessibility scores do not replace keyboard, reflow, focus and assistive-technology checks. The plan records actual manual results rather than claiming certification. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Decisions that documentation cannot settle

The owner must settle compute host/budget, Supabase region, merchant entity/provider, domain and sender access, retention, grandfathering, billing scope, refund/grace and scheduled-content downgrade policies before the dependent work. The plan states proposed defaults but does not treat missing answers as approval.

No vendor subscription prices, account eligibility, conversion uplift, exact visitor counts or production latency are asserted. Founder reservations, claim-all ownership and staged migration/rollback are project design proposals informed by the existing contracts, not ready-made vendor features.

## Research tooling

Agent Reach guidance was read. Its executable was unavailable and the recommended `mcporter` Exa route failed because `acorn` was missing. Research used the built-in web tool against primary official sources; no research tool/package was installed or repaired, and no service was mutated.
