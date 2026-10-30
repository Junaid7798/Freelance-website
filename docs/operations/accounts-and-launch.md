# Accounts, passwords, and the live site

> **Superseded on 2026-10-30:** this page records 20 October and is kept as history. Since then: production serves the app on the apex `https://flought.com` and `www.flought.com` redirects (308) to it; Supabase production has every migration through `20261031000200`, including the renewal migrations `20261025000100` and `20261025000200`; the production Vercel environment has `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED` and `LIVE_CHECKOUT_ENABLED` all `true` (paid checkout is on) and `DODO_PAYOUT_COUNTRY` set; the authentication cutover was seeded and finalized for 4 test accounts; there are no real users yet. `FLOUGHT_AUTH_SIGNUP_ENABLED`, `LAYOUT_COMMERCE_WRITES_ENABLED`, `BUILDER_LAYOUT_WRITES_ENABLED` and `TRUST_PROXY` are on and `MIN_WRITER_VERSION=2`; `FLOUGHT_ANALYTICS_ENABLED` and `FLOUGHT_GOOGLE_AUTH_ENABLED` are not set. Wherever the text below says checkout is off, the live site is `www`, the apex must stay unchanged, or `NEXT_PUBLIC_SITE_URL` is the `www` address, read the current state above. Current state: `docs/HANDOFF_2026-10-30_session4.md`.

> Historical record of the October 20 release, not instructions for the pending authentication upgrade. The upgrade requires email proof and a staged legacy-account cutover; use `authentication-upgrade.md` and the current production-readiness record for current rollout requirements.

Recorded 20 October 2026. This describes the published site's behavior at that time. Follow `docs/PRICING.md` for current prices. Do not copy secret values into this document or into git.

## What a visitor does

1. Open `https://www.flought.com/studio`. Refresh if an older “email me a link” screen is still showing.
2. Leave **New page** selected. Enter an email and a password of 8 to 72 characters. Press **Create my page**.
3. Studio opens immediately with a blank page. Add a name and the first link, then publish. Nothing is sent to the inbox.
4. On that same browser, Studio opens again without asking for the password. The browser keeps the sign-in session.
5. On another device, or after **Sign out on this device**, choose **I already have one** on Studio, or **Sign in** in the header or footer. Enter the same email and password.

**Sign in** in the header goes to `/account`. Below 900px wide it is the first item in the menu, and it is also in the footer. The header itself stays the wordmark, **Open Studio**, and the menu button.

The password field stays quiet until it has at least 8 characters. The server checks the same limits again.

## How the account is created

`POST /api/auth/sign-up` accepts JSON `{ email, password }` from the same site only.

- The email is trimmed and lowercased. It must contain one `@` and a dot in the domain, and it must be at most 254 characters.
- The password must be 8 to 72 characters. 72 is the length the password hash accepts.
- The request is rejected unless `FLOUGHT_DATA_BACKEND=supabase`. On the local SQLite file the response is 503: “Sign-in is unavailable right now.”
- The server creates the account with the Supabase secret key and sets `email_confirm: true`. Supabase marks the email confirmed at that moment. No confirmation message is sent. This is why Studio can open immediately. The product still refuses an account whose `email_confirmed_at` is empty.
- The same request then signs in with that email and password. The browser stores the session and is sent to `/studio?new=1`.

If that email already has an account, the response is 409: “That email already has a page. Sign in instead.” A wrong password on sign-in is 401: “That email or password does not match.” The sign-in response does not say whether the email exists. Other failures are 503 with a short retry message.

`POST /api/auth/sign-in` uses the same email and password checks and calls Supabase password sign-in. It does not send a link. The account page reloads the signed-in account after a successful sign-in. Studio sends a returning visitor to `/studio`, which opens their saved drafts.

## How the password is stored

The browser sends the password once, over HTTPS, to the Flought server. The server passes it to Supabase Auth. Supabase stores only a one-way hash in its own account database (`auth.users`). Flought does not write the password into the page, a profile row, a cookie, local recovery, or a log line.

The hash cannot be turned back into the password. A forgotten password cannot be looked up and shown. The only recovery is to set a new one.

After a successful sign-in, Supabase returns a session. The Next.js server stores that session in HttpOnly cookies (`SameSite=Lax`, `Path=/`). The cookie is marked Secure when the request arrived as HTTPS (`x-forwarded-proto: https`, which Cloudflare sends). The password is not in the cookie. Signing out calls Supabase sign-out for this browser only (`scope: 'local'`) and leaves the account and the page in place.

## How the page is saved

The page and the password are different records.

- The password identifies the account.
- The page (name, links, theme, publication) is stored in Supabase and owned by `account:` plus that account’s id.
- A confirmed signed-in user is the only owner used when the data backend is Supabase. Saves from another account are rejected. Studio checks the account again before it reads or writes a draft.
- Publish updates the shared public page. A draft stays private until publish. Public pages and metadata read the published record, not the browser draft.
- The browser also keeps a private recovery copy so an unsaved edit can be reviewed after a reload. That copy is not the password and is not the public page.

On a laptop whose `.env` still says `FLOUGHT_DATA_BACKEND=sqlite`, Studio opens without an account and saves into `.data/`. That local file is not the live site. Do not delete `.data`.

## Password reset

The published site, commit `0e2286d`, signs in with an email and a password. That commit does not include a Forgot password screen.

The working tree adds Forgot password on `/account`, `POST /api/auth/reset`, and a new-password page at `/account/reset`. Those screens reach www.flought.com only after they are committed and deployed. Supabase Auth SMTP and `https://www.flought.com/auth/callback` are already saved, so a reset link can be delivered once that code is live.

Until then:

- This browser can keep editing as long as it stays signed in.
- A new device needs the original password.
- Signing out, clearing the site’s cookies, or using a browser that has never signed in locks the page behind that password.
- Nobody, including Flought, can read the old password back. Setting a new one by hand is a support action with the Supabase secret key (`auth.admin.updateUserById`). It is not a button on the published site, and it must not be exposed to the browser.

`GET /auth/callback` is the landing address for a reset link. New sign-in does not create those links.

## Why the email link was dropped

The first production sign-in asked Supabase to email a one-time link. Supabase accepted the request and sent it through the built-in test mailbox `noreply@mail.app.supabase.io`. That mailbox allows about two messages an hour. After one test send, the real attempts were refused with `over_email_send_rate_limit` (HTTP 429). The screen said the link could not be sent. No message reached the inbox.

Clerk was not added. Supabase is already the account system. A second login product would mean a second user database. The missing piece was delivery of mail, not the account record.

`mail.flought.com` is a verified Resend sender. Product notices go out from `notices@mail.flought.com`. A Cloudflare Worker named `flought-jobs` calls `POST /api/jobs/mail` every 5 minutes. Do not send Flought mail from `shiprank.online`. The owner saved Supabase Auth custom SMTP and the redirect `https://www.flought.com/auth/callback`. Those settings are not readable from the database tools.

## What is live

| Piece | Current value |
| --- | --- |
| Public site | `https://www.flought.com` serves the landing page through Cloudflare |
| Studio | `https://www.flought.com/studio` asks for an email and a password |
| App host | Vercel Hobby, project `flought`, Node 24.x, region `hnd1` |
| Git | Private `github.com/Junaid7798/flought`, branch `main`. A push to `main` deploys production |
| Password sign-in commit | `0e2286d` (20 October 2026). Production deployment was ready and aliased to `www.flought.com` |
| Earlier production commits | `e1a8cf7` published the app. `4f3a110` let the Cache Components build finish. `030dd2e` added the first Studio start screen, which the password screen replaced |
| Data | Supabase project Flought, ref `mvtrkjbrpouciqwrxost`, Tokyo (`ap-northeast-1`), Postgres 17. Schema, quotas, early-customer slots (the `founder_slots` table), mail outbox, and custom-hostname tables are applied. Do not re-apply the early migrations |
| DNS | Cloudflare zone `flought.com` is active. Nameservers are `lily.ns.cloudflare.com` and `peyton.ns.cloudflare.com`. SSL is Full (strict) |
| `www` record | CNAME to `cname.vercel-dns.com`, proxied (orange cloud). Domain is verified on the Vercel project |
| Apex and mail | (Superseded 2026-10-30: the apex `https://flought.com` now serves the app and `www` redirects to it.) Left as they were on 20 October. Do not change apex `A` records or mail records as part of the web launch. Apex `flought.com` without `www` is not the live app |
| Local app | `.env` stays on SQLite and `http://localhost:3000` until that file is changed on purpose |

`flought.vercel.app` can show the app, but that host is not a public Flought page, so the page says the address is not connected. Use `www.flought.com`.

Vercel deployment protection can ask for a Vercel login on `*.vercel.app` addresses. The custom domain does not.

## Production environment

Set on Vercel for production, preview, and development unless noted. Values live in Vercel and in the gitignored `.env`. They are not repeated here.

| Name | Production |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.flought.com` (superseded 2026-10-30: the apex `https://flought.com`) |
| `NEXT_PUBLIC_SUPABASE_URL` | The Flought project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public client key. Safe to expose to the browser |
| `SUPABASE_SECRET_KEY` | Server only. Sensitive. Used to create confirmed accounts and for service data access |
| `FLOUGHT_DATA_BACKEND` | `supabase` on production and preview. The local `.env` file remains `sqlite` |
| `FLOUGHT_WRITE_MAINTENANCE` | `false` |
| `DODO_CHECKOUT_ENABLED` | `false` (superseded 2026-10-30: `true` in production) |
| `FLOUGHT_PRO_READY` | `false` (superseded 2026-10-30: `true` in production) |
| `LIVE_CHECKOUT_ENABLED` | `false` (superseded 2026-10-30: `true` in production) |
| `MAIL_JOB_SECRET` | Production only. Sensitive. Authorizes the mail job |
| `RESEND_API_KEY` | Production only. Sensitive. Send-only key for `mail.flought.com` |
| `RESEND_FROM` | Production only. `Flought <notices@mail.flought.com>` |
| `HEALTH_READINESS_SECRET` | Production only. Sensitive. Authorizes `GET /api/health/ready` |

`NEXT_PUBLIC_SITE_URL` must be HTTPS when production uses Supabase. The owner cookie’s Secure flag follows the forwarded protocol, not `NODE_ENV` alone.

## What stays off

> Superseded on 2026-10-30: checkout is now on and `DODO_PAYOUT_COUNTRY` is set; the apex now serves the app. Only analytics and Google sign-in remain off (variables not set), and custom domains stay off until Pro is sold.

- Checkout, Dodo products, and `DODO_PAYOUT_COUNTRY`. Do not guess the payout country. Do not set `FLOUGHT_PRO_READY` until traffic, the join email, CSV export, schedules, and one custom domain work on a staging pass. `POST /api/billing/reconcile` stays unscheduled until Dodo exists.
- Custom domains. Cloudflare for SaaS stays off until Pro is sold. Pages without Pro stay at `flought.com/{handle}`.
- A second analytics vendor, Clerk, Cloudinary, or another file store. Supabase holds accounts, profiles, subscribers, events, and images. Cloudflare holds DNS, HTTPS, country, and later custom hostnames. Resend holds the mail Flought sends. Dodo will hold charges.
- Moving the Next.js app onto Cloudflare Workers. The app stays on the Node 24 origin. Cloudflare is the edge in front of it.
- Apex DNS and mail DNS.

Prices, the trial, what stays after the trial and what needs Pro are in `docs/PRICING.md`. There is no permanent Free plan: the stored `free` state means a page without Pro, including a page after its trial. Every profile is stored in that state until checkout is enabled.

## Code map

| Concern | Where it lives |
| --- | --- |
| Email and password rules, and the messages for a taken email or a wrong password | `src/lib/auth/password.ts` |
| Create the account and sign in immediately | `src/app/api/auth/sign-up/route.ts` |
| Return visit | `src/app/api/auth/sign-in/route.ts` |
| Sign out this browser | `src/app/api/auth/sign-out/route.ts` |
| Session cookies and “is this email confirmed?” | `src/lib/auth/server.ts` |
| Account id used as the page owner | `src/lib/auth/identity.ts` |
| Studio start screen | `src/components/studio/StudioStart.tsx` |
| Account page | `src/app/account/page.tsx`, `src/components/account/useAccount.ts` |
| Rule tests | `tests/auth-config.test.cjs` |

Generic Studio button styles stay low in specificity. The start-screen layout is under `.studio-start` in `src/components/studio/studio.css`.
