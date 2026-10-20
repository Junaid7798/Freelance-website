# Flought

A creator profile editor with four layouts: Stack, Story, Player and Local. Build a personal page, preview it, save a private draft and publish it to a shared server.

## Run locally

Requires **Node.js 24 or newer**. SQLite is provided by Node; no database package is required.

```powershell
npm install
npm run dev
```

Open [Studio](http://localhost:3000/studio) or the [homepage](http://localhost:3000/).

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm start
```

## What works

- Shared publication: other browsers read the same published profile and server-generated social metadata.
- Private drafts, revision conflict detection and cookie-based creator ownership.
- Subscriber collection with owner-only CSV export, duplicate-email handling and explicit errors.
- Durable JPEG/PNG/WebP/GIF uploads, avatar cropping and background positioning.
- Content / Appearance / Settings editor with mobile Edit / Preview, ordering, duplication, deletion undo and local recovery.
- Custom layouts, headers, fonts, colors, backgrounds, link styling, social icons and readable default forms.
- Newsletter, map, business hours, booking/contact, events, audio and supported media blocks in every layout.
- UTC schedules with timezone-aware editing and business opening hours, including overnight periods.
- Linktree import with bounded scraping, real failure responses and explicitly separate sample profiles.
- UTM hrefs, guarded native links, ordinary modified-click behavior and deduplicated optional ad pixels.

## Storage and ownership

The server uses SQLite and raster files in `.data/`, which is excluded from source control. Back up this directory to retain profiles, subscribers and media. Do not remove it to clear a build.

For deployment, configure:

```text
FLOUGHT_DATA_DIR=/absolute/path/to/persistent/flought-data
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

Use a **persistent Node server/volume**. Multiple processes can share the same SQLite file on the same host; separate instances must not use independent local copies. A temporary serverless filesystem needs a shared database/object-storage adapter.

Accounts use email and password on `/account` and Studio. Sign-up creates a Supabase account with the email already confirmed (`email_confirm: true`), so Studio can open immediately without a confirmation message. Sign-in works on another device with the same credentials. Forgot password sends a reset link by email; after the recovery callback, `POST /api/auth/reset/confirm` requires the HttpOnly HMAC cookie `flought_recovery_proof` (15 minutes, derived from the Supabase secret) and then signs out other sessions. The legacy HTTP-only owner cookie still authorizes writes during migration; confirmed-account sessions are the long-term model. Production cookies require HTTPS. Clearing site cookies or signing out on a device requires the password (or a completed reset) to edit again on that device.

Saving a handle change moves that profile and its subscriber list together. If it was already public, the address changes immediately while other edits remain private until Publish.

Local storage is draft recovery only. It is not publication or subscriber storage. Failed online saves remain unsaved and can be retried.

## Styles

Flought uses a warm light brand with charcoal typography and gold actions. The homepage offers four interactive example layouts, three starting themes and independent private draft creation. New blank pages start with Flought Light; existing saved creator themes retain their appearance. Desktop artwork uses native scroll animation, with static mobile and reduced-motion alternatives.

See [the design system](DESIGN.md), [the completed plan](docs/LIGHT_BRAND_IMPLEMENTATION_PLAN_2026-10-19.md) and [delivery evidence](docs/LIGHT_BRAND_DELIVERY_2026-10-19.md).

`src/styles/globals.css` is the editable Tailwind/global stylesheet. `src/app/globals.css` is generated and minified.

The npm scripts compile styles with the already installed Tailwind compiler before building/starting development. Development also watches source changes. This avoids the custom Turbopack CSS-loader worker failure observed on this Windows setup. Use the npm scripts rather than invoking Next directly when styles have changed.

Profile components use container queries so the narrow preview and the actual mobile page share responsive behavior. Optional font families are not globally preloaded.

## Verification and scope

Regression tests use Node's built-in test runner and the installed TypeScript/React toolchain (308 tests as of 20 October 2026). They cover ownership, shared publication/leads, save failures, imports, navigation, pixels, theme/block rendering, schedules/hours, upload validation, recovery, auth routes, adapter parity and editor hooks.

Traffic charts may be labelled illustrations where sample data is shown; paid traffic uses the server ingest path when enabled. Checkout and live custom-domain activation are not turned on in production yet. Field Web Vitals report through `POST /api/vitals` via `PerformanceObserver` in the client reporter (no `next/web-vitals` import). Homepage declared JS gzip is budget-checked against the 20 October baseline (`npm run build` then `node scripts/measure-home.mjs --budget`). No claimed Lighthouse score or global latency is a measured guarantee.

Planning/review records:

- [Pricing](docs/PRICING.md)
- [Original code review](docs/CODE_REVIEW_2026-10-19.md)
- [Frontend/customization plan](docs/FRONTEND_UI_CUSTOMIZATION_PLAN_2026-10-19.md)
- [Implementation status](docs/IMPLEMENTATION_STATUS_2026-10-19.md)
- [Session history](docs/SESSION.md) (older entries in [SESSION.md](SESSION.md))
