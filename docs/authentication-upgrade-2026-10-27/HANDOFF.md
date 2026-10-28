# Authentication upgrade — local delivery

Branch `codex/authentication-upgrade`. This closes the interrupted local implementation. Staging, legacy-account cutover and production deployment stay closed.

## What is in place

- Signup no longer creates an auto-confirmed user. Valid signup, resend and recovery responses stay generic.
- Email links open an inert confirmation screen and are redeemed only by an explicit POST.
- Legacy accounts keep page access, subscription viewing and cancellation, and must finish recovery proof, password replacement and checked session revocation before fresh verification is recorded.
- Recovery uses a one-use challenge. Old PKCE recovery links ask for a fresh link and do not grant recovery.
- Auth limits fail closed when shared storage is missing. Forwarded client addresses are trusted only when `TRUST_PROXY=true`.
- Sign out is explicit: this device, or all devices.
- Google starts only when `FLOUGHT_GOOGLE_AUTH_ENABLED=true` and `auth_google_ready()` returns true. The button requests `openid email profile`. The production provider was already disabled; this pass did not change it.

## Verification

| Check | Result |
| --- | --- |
| `npm test` | 715 pass, 0 fail |
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run build` | pass, 61 pages, with `NEXT_PUBLIC_SITE_URL=http://localhost:3100` |
| `npm run db:test` | 54 migrations, 14/14 scenarios on local PostgreSQL 18.6 |
| Account UI | mocked Playwright pass; no horizontal overflow or targets under 44px at 320–1440px |
| Homepage JS | 208,811 gzip bytes, shell and served HTML; 836 bytes under 209,647 |
| Homepage CSS | 16,893 gzip bytes |

The account preview at `http://localhost:3100/account` uses isolated `.data/authentication-verification`, SQLite, and signup, Google and checkout flags off. The Playwright script mocks API routes and does not contact Supabase or Google. Captures are in `account-captures/`.

## Still closed

- No dedicated staging project was available, so real confirmation mail, password recovery, session revocation and Google identity collisions were not exercised.
- The finite legacy cohort has not been seeded or finalized. Do that with `docs/operations/authentication-upgrade.md` before applying the gate migrations to production.
- Supabase Site URL is still `https://www.flought.com` with only the www callback. Change it to `https://flought.com` and add `https://flought.com/auth/callback` in the dashboard before relying on production links.
- No production migration, deployment, test email or OAuth exchange was performed.
