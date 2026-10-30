# Dodo billing operations

> **Superseded on 2026-10-30:** checkout is no longer off. In production `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED` and `LIVE_CHECKOUT_ENABLED` are all `true` and `DODO_PAYOUT_COUNTRY` is set. The renewal migrations `20261025000100` and `20261025000200` are applied (Supabase production has every migration through `20261031000200`). There are no real users yet. The text below, including "Implemented locally" and "Checkout is unavailable by default", records the 19-25 October state; the default-off rule describes an environment with no variables set. Current state: `docs/HANDOFF_2026-10-30_session4.md`.

Implemented locally on 2026-10-19. No provider account, products, secret values, hosted checkout, external worker, live charge or deployment was created. Checkout is unavailable by default. Apply the migrations only to an explicitly selected isolated staging project first.

## Configuration and release gate

The adapter uses the existing Supabase SDK only. Configure these server values through the deployment secret manager; never put them in public variables or browser storage:

| Variable | Meaning |
| --- | --- |
| `DODO_ENVIRONMENT` | Explicit `test_mode` or `live_mode`; no default |
| `DODO_API_KEY` | API key for that environment |
| `DODO_WEBHOOK_SECRET` | Endpoint secret for raw Standard Webhooks verification |
| `DODO_PRODUCT_PRO_MONTHLY` | Fixed USD $6.00 monthly subscription product |
| `DODO_PRODUCT_PRO_ANNUAL` | Fixed USD $48.00 annual subscription product |
| `DODO_PRODUCT_PRO_ANNUAL_EARLY` | Fixed USD $36.00 annual subscription product, sold by the server only to the first 100 annual customers |
| `DODO_CHECKOUT_ENABLED` | Must explicitly equal `true` |
| `FLOUGHT_PRO_READY` | Must explicitly equal `true` only after every advertised paid capability passes staging verification |
| `LIVE_CHECKOUT_ENABLED` | Defaults off; must explicitly equal `true` for live mode, after final user approval |
| `BILLING_RECONCILE_SECRET` | Independent server worker bearer credential, at least 32 characters |

Account billing also requires `FLOUGHT_DATA_BACKEND=supabase`, the normal Supabase server configuration and a fixed `NEXT_PUBLIC_SITE_URL`. The private database singleton `private.runtime_config.billing_environment` starts NULL and must match the selected Dodo environment. Use separate staging and production databases; do not reuse test entitlements as production grants. No migration enables either environment.

Before checkout, the server retrieves the configured product and rejects changed currency, amount, recurrence, discounts, localized pricing, purchasing-power parity, pay-what-you-want or trials. Do not enable `trial_period_days` on the Dodo products. The 14-day Pro clock is a Flought entitlement (`source = 'trial'`), started on first publish only when `trials_enabled` is on. A paid snapshot may replace that row. An unpaid snapshot must leave an unexpired trial in place. Checkout, portal, webhook, and reconcile request bodies stay unchanged. Customer details come from the confirmed account. Product IDs, amounts, customer IDs and return URLs supplied by the browser are ignored.

Merchant country/payout eligibility, business/product acceptance, account approval, tax presentation, refund/support terms and the three product configurations still require provider/account verification. No eligibility is inferred from the developer's locale.

## API contracts

- `GET /api/billing/status?handle=owned-handle` resolves a confirmed account's owned profile and returns its server UUID, `plan`, `validUntil`, `checkoutStatus`, `checkoutAvailable` and actual unreserved `earlyRemaining` (early-customer slots left). `?profileId=UUID` also works. It never returns a provider customer ID.
- `POST /api/billing/checkout` accepts `{profileId, product, requestKey}`. Product is `proMonthly` or `proAnnual` only; `proAnnualEarly` and the retired `founderLifetime`/`lifetime` keys are rejected with a 400. For `proAnnual` the server first prepares `proAnnualEarly` (its own derived request key) and falls back to standard `proAnnual` only when the database answers 409 `The early-customer price is sold out.`; any other failure is returned and never sells the standard price. requestKey is a stable UUID for that action. Same-origin, verified account and ownership checks precede provider checkout creation.
- Checkout returns `{status:'ready',url}` only after the session relation is stored. A duplicate uncertain creation returns HTTP 202 `{status:'pending'}`; settled/revoked checkouts have explicit states. A provider/network/storage failure returns 503, never a simulated success.
- `POST /api/billing/portal` accepts `{profileId}` and resolves the stored owned customer. Portal creation explicitly sets `send_email=false` and exposes only the hosted URL.
- `POST /api/webhooks/dodo` verifies the exact raw body, rejects bodies over 64 KiB and timestamps outside five minutes, and stores a durable deduplicated inbox entry before returning 200. Only minimal object IDs/type hints and a body digest are retained; card and customer payloads are omitted.
- `GET /api/billing/subscriptions` lists the signed-in account's paid subscriptions (profile, handle, plan, amount, status, `cancelAtPeriodEnd`, `validUntil`) plus `cancelAvailable`. It never returns provider ids. The account page's Billing panel reads it.
- `POST /api/billing/cancel` accepts `{profileId, confirm: true}` and cancels that page's subscription at the end of the paid period. It is the second click of the two-click cancel: the panel's first click only opens a confirm step that shows the end date. Same-origin, verified account, ownership, `confirm === true` and a rate limit (6 per 15 minutes per account) are checked before any provider call. The server resolves the subscription from its own records, re-fetches it from Dodo, requires the customer to match and the status to be `active`, then sends `PATCH /subscriptions/{id}` with `{cancel_at_next_billing_date: true}` and requires the response to confirm the flag. A subscription Dodo already marks for cancellation is not patched again, so a repeat is harmless. The subscription list is scoped to the payer (`billing_checkouts.user_id`, the account the reminders go to), not the current profile owner, so a transferred page never lets its new owner cancel the payer's plan. Once the provider confirms, `billing_mark_cancel_requested` sets `cancel_at_period_end` at once so no reminder can go out while the reconcile waits for the checkout lease. It then reconciles the checkout so the full terms are stored; if that fails the cancellation still stands and the next webhook or sweep repairs the stored copy. Pro continues until `validUntil` (the paid service period) because the subscription stays `active` at Dodo; when Dodo ends it, the normal `subscription.cancelled` path revokes the checkout and the entitlement read enforces the expiry.
- Browser return navigation has no granting endpoint. Rights come only from reconciliation of authoritative provider receipts.

## Worker, replay and monitoring

Configure an external scheduler to POST `/api/billing/reconcile` with `Authorization: Bearer <BILLING_RECONCILE_SECRET>` at least every minute. Provisioning that scheduler is still outstanding. Each call processes one durable event; an idle call repairs one checkout older than fifteen minutes. Increase scheduling frequency if backlog warrants it. The route requires a runtime that supports its 120-second bound.

The inbox uses unique webhook IDs, payload conflict detection, a two-minute worker lease, eight attempts and a five-minute retry delay. Expired final-attempt leases become dead letters. Each reconciliation acquires a checkout fencing token, then re-fetches provider state. The database atomically records payment facts, projects the entitlement, claims a settled early-customer slot and completes the event. A stale worker cannot commit after its lease is replaced.

Subscription reconciliation lists the first 100 successful payments from the preceding 370 days and retrieves up to twenty receipts whose paid service periods remain current. Full pages or excessive current receipts stop with an operator-review error; they never silently grant from truncated history. This bound covers the configured monthly/annual products and must be re-evaluated before introducing other billing frequencies. Initial checkout and event-specific receipts are also re-fetched.

The worker returns counts of `deadEvents`, `overdueEvents` and `uncertainCheckouts`. Any nonzero count yields HTTP 503 with `attentionRequired:true`. Attach deployment monitoring to these failures before release. Inspect only necessary identifiers through service-role administration; never log full webhook bodies, API keys or customer/card payloads. Resolve the provider/storage failure before resetting a dead event to retry under controlled service-role administration.

Cancellation, renewal failure and delayed/out-of-order notifications always use fresh provider state. A subscription can grant only its confirmed successful payment's service period, including its start and end. A next-billing estimate never extends rights. Past-due/failed renewal state preserves already paid time with no added grace. Paused/on-hold/cancelled/expired state suspends service. Cancel-at-period-end preserves the paid period while the provider remains active. Expiry is enforced by entitlement reads even if the worker is delayed.

Any settled partial/full refund or unresolved/lost/accepted/expired dispute suspends that receipt's rights. A fresh won/cancelled dispute state can reinstate an otherwise valid receipt. Existing designs and subscriber data are retained. These conservative reversal defaults require review against the merchant's published policy before enabling purchases.

## Renewal reminders

Migration `20261025000200_renewal_reminders_and_cancel.sql` adds `billing_checkouts.cancel_at_period_end` and `next_billing_at` (written from Dodo's `cancel_at_next_billing_date` and `next_billing_date` by reconciliation, under the checkout lease, before the snapshot is applied; they never extend rights) and lets `private.mail_outbox` hold rows of kind `renewal_reminder`.

The mail job (`POST /api/jobs/mail`, `MAIL_JOB_SECRET`) now also calls `queue_renewal_reminders(7)` and sends what `claim_renewal_reminders()` returns. Only annual subscriptions (`proAnnual`, `proAnnualEarly`) that are `active`, not set to cancel and renew within the next 7 days are queued, once per renewal date (a unique index plus a two-day tolerance for a shifting date), to the confirmed account email. Monthly plans get no reminder, as promised ("7 days before any annual renewal"). A pending reminder is skipped, not sent, if the customer cancelled or the renewal date moved on before delivery. Delivery reuses `complete_mail_notice` (five attempts, rising delay); a claim older than 15 minutes (a crashed worker) can be claimed again, and the Resend idempotency key is the outbox row id, so a retry cannot send a second copy. The job response reports `renewalReminders: {queued, sent, failed}`.

The reminder is only as timely as the job schedule (every 1-5 minutes is fine; a daily run also works because the window is 7 days) and as `next_billing_at`, which is refreshed whenever the subscription is reconciled (webhook or sweep).

Unverified against the live provider: `PATCH /subscriptions/{id}` with `cancel_at_next_billing_date` is taken from Dodo's official TypeScript SDK contract (`SubscriptionUpdateParams`); run one cancel against a Dodo `test_mode` subscription before relying on it, including that the subscription later becomes `cancelled` on its billing date.

## Early-customer reservations and uncertain creation

There are only two plans, Pro monthly ($6.00) and Pro annual ($48.00); the first 100 annual customers pay $36.00 per year while subscribed. There are no lifetime passes and no free plan. The 100 `founder_slots` rows (name kept) now count early-customer annual purchases, and `proAnnualEarly` checkouts reserve them. Exactly 100 numbered slots exist. One global transaction lock serializes allocation; unique account/profile/checkout constraints prevent duplicate creators consuming multiple slots. Active checkout retries and distinct request keys reuse the same profile/product checkout. Another profile under an allocated account is refused the early price (409) and does not currently fall back to the standard annual product automatically. The slot is marked claimed only after a verified succeeded payment; refunds/disputes never recycle a claimed slot.

The two-plans migration (`20261024000400_two_plans_checkout_lifecycle.sql`) releases unclaimed slots after 60 minutes when a checkout is still `creating` or `ready` and no recorded paid receipt exists, and also revokes stale unpaid checkouts of every product after the same 60 minutes (H4), so an abandoned monthly checkout no longer blocks that profile and product. Checkout preparation and the reconcile worker invoke the service-only release function, which returns `{released, expired}`; the worker logs non-zero counts and returns them as `release`. Released checkouts become `revoked`; a retry with the same request key may revive a checkout that never had a subscription (it takes the current provider product and amount) and reserve its previous slot if available, or another available slot. A revoked checkout that did have a subscription (the customer cancelled or the subscription expired) is retired instead: its request key is replaced, it keeps its subscription and sessions so late provider events still find it, and a fresh checkout row opens. Claimed slots are retained. An early customer whose subscription lapsed is told the early price is sold out and the server falls back to the standard annual price: the early price lasts only while the customer stays subscribed.

The derived request key includes the profile (`flought.checkout.v2:account:profile:product`), so a second profile on one account has its own key. While one profile of an account has a fresh (under 60 minutes) pending checkout for a product, another profile of that account is refused a second pending checkout for the same product (409, "You already have a pending checkout for this product on another profile.").

Known residual risks, from the Opus review of the migration: (a) a payment on an early-price session that was released after 60 minutes but is still payable at Dodo can leave a $36 customer without a slot (`founderUnassigned` in queue health shows it); keep Dodo checkout sessions short-lived or refund; (b) a session created at Dodo whose attach call failed is not in the session history, so a payment on it after a revival is held for review; (c) an attacker with 100 confirmed accounts could keep every early slot reserved by re-requesting each hour; watch `earlyRemaining`.

Provider creation remains tied to the persisted active checkout attempt. A timeout/crash leaves an uncertain checkout for reconciliation rather than immediately creating another session. Reviving a revoked checkout can create a new provider session; this is not a provider idempotency guarantee. Every session a checkout ever had is kept in `billing_checkouts.provider_session_history` (M3), so a payment made on an earlier session of a revived checkout is still found and applied. A later verified payment attempts to claim its held slot, reclaim its former free slot, or claim another free slot. The queue health response includes `unresolvedEvents` and `founderUnassigned` alongside dead, overdue and uncertain work.

Releasing a database reservation does not prove an older hosted session is no longer payable. Verify late payment after release, revival, exhausted capacity and lost hosted URLs in the Dodo sandbox before enabling checkout. These are required provider lifecycle checks, not completed PostgreSQL/provider verification. Local SQLite reference models now live under `tests/fixtures/billing/`; the active billing backend is Supabase only.

## Verification still required

Offline tests exercise actual route handlers, fixed catalog/config gating, signature byte/timestamp binding, body bounds, minimal durable inbox receipt, duplicate checkout reuse, uncertain creation, authoritative replay/refund projection, paid periods and worker retry/fencing contracts. SQL tests inspect migration contracts only. No real PostgreSQL migration, role/RLS integration, concurrent reservation race or Dodo sandbox lifecycle was run in this workspace.

Before release, apply every migration to isolated staging and test 120 simultaneous distinct creators (exactly 100 slots), simultaneous distinct keys for the same creator/profile, another profile under an allocated creator, ownership denial, renewal/cancellation/failure/refund/dispute/reinstatement, asynchronous late payment, duplicate/out-of-order events, missed-webhook repair, crash recovery, provider/database outages, invalid signatures and final-attempt dead letters. Verify the external scheduler/alert path and all advertised Pro services. Keep live checkout disabled until this evidence and the unresolved recovery policy are reviewed and final user approval is given.

## Official references inspected

- [Dodo checkout sessions guide](https://docs.dodopayments.com/developer-resources/checkout-session)
- [Dodo webhook signing, retry and event guidance](https://docs.dodopayments.com/developer-resources/webhooks)
- [Official generated checkout REST contract](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/resources/checkout-sessions.ts)
- [Official payment and paid service-period contract](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/resources/payments.ts)
- [Official product contract](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/resources/products/products.ts)
- [Official subscriptions REST contract (update, cancel at next billing date)](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/resources/subscriptions.ts)
- [Official customer portal REST contract](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/resources/customers/customer-portal.ts)
- [Official page-number pagination contract](https://github.com/dodopayments/dodopayments-typescript/blob/main/src/core/pagination.ts)
