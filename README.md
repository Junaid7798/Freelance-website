# Flought

A creator platform for collecting links, work, media and contact options into a personal page. Explore eighteen purpose-built templates, personalize a private draft in Studio, preview it, and publish only when you're ready.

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
- Eighteen purpose-built templates with profession/style/search filters, two-step private setup and user-only starter data.
- Eight opt-in presentation families with shared headers/cards, purpose-matched original demonstration imagery and safe legacy-theme handling.
- Live template trials with current-design comparison, content editing, Apply/Cancel and five appearance undo steps.
- Four Quick style choices, collapsed detailed controls, click-to-edit preview targets, five optional content compositions and an independent cover image.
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

Flought uses porcelain, deep ink and cobalt for its light-first application identity. The homepage pairs three actual-render flagship previews with an eighteen-template collection, eight featured choices, search and profession/style filters. A controllable Choose / Personalize / Publish demonstration explains private drafts and explicit publication.

Creator designs opt into Portrait, Portfolio, Publication, Media, Hospitality, Commerce, Poster or Professional presentation. This changes shared header/card/type treatments while `contentLayout` controls block placement. Missing or unknown presentation values preserve legacy rendering; new blank profiles still start with Flought Light. Explicitly applying a template preserves creator content, uploads and destinations. Old saved template themes have a Previous design indicator rather than receiving an automatic redesign.

Local generated WebP demonstration assets have separate avatar, cover/background and block-image roles. They never populate a user's starter or replace creator uploads. Native SVG marks and HTML text remain separate from generated photographs. The hero uses a single 550ms desktop entrance with a short stagger; selection transitions are brief, scrolling stays native, and reduced motion removes movement.

All eighteen template thumbnails and the three actual Studio demonstration captures are refreshed. Independent AI-assisted screenshot review accepted all 54 finished, minimal and different-creator states after the consolidated layout corrections. See [the design system](DESIGN.md), [delivery evidence](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_DELIVERY_2026-10-23.md), [independent review](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_REVIEW_2026-10-23.md) and [capture provenance](docs/PREMIUM_CAPTURE_ASSETS_2026-10-23.json) for the scope and limits of that acceptance.

`src/styles/globals.css` is the editable Tailwind/global stylesheet. `src/app/globals.css` is generated and minified.

The npm scripts compile styles with the already installed Tailwind compiler before building/starting development. Development also watches source changes. This avoids the custom Turbopack CSS-loader worker failure observed on this Windows setup. Use the npm scripts rather than invoking Next directly when styles have changed.

Profile components use container queries so the narrow preview and the actual mobile page share responsive behavior. Optional font families are not globally preloaded.

## Verification and scope

Regression tests use Node's built-in test runner and the installed TypeScript/React toolchain. The premium redesign started from a 382-test baseline; new coverage checks presentation validation, legacy rendering, resets/history, sparse content and demonstration-data isolation. Existing coverage includes ownership, shared publication/leads, save failures, imports, navigation, pixels, schedules/hours, uploads, recovery, auth, adapter parity, setup/media URLs, trials, focus and appearance undo. Record the current run count and result in the execution/delivery evidence rather than treating the baseline as a final result. Test-only billing reference models and provider fakes live under `tests/fixtures/`; they do not establish live PostgreSQL or provider behavior. Typecheck rejects unused local declarations and parameters.

A scripted first run saved a useful private draft in 47.063 seconds. Trial comparison, content editing, Cancel, Apply and appearance undo were exercised without publishing the draft. This is automation evidence, not a human usability study. Physical devices, screen readers and operating-system reduced-motion settings remain unverified. Final verification passed: 413/413 tests with none skipped, clean typecheck/lint and a production build generating 47 pages. Homepage JavaScript measures 203,993 gzip bytes, 5,654 below the 209,647-byte cap; see [the measured resources](docs/PREMIUM_VISUAL_FINAL_RESOURCES_2026-10-23.json), [test log](docs/PREMIUM_TEST_RESULTS_2026-10-23.txt) and [build log](docs/PREMIUM_BUILD_RESULTS_2026-10-23.txt).

Traffic charts may be labelled illustrations where sample data is shown; paid traffic uses the server ingest path when enabled. Checkout and live custom-domain activation are not turned on in production yet. Field Web Vitals report through `POST /api/vitals` via `PerformanceObserver` in the client reporter (no `next/web-vitals` import). Homepage declared JS gzip is budget-checked against the 20 October baseline (`npm run build` then `node scripts/measure-home.mjs --budget`). No claimed Lighthouse score or global latency is a measured guarantee.

Planning/review records:

- [Purposeful templates delivery and verification](docs/archive/completed-reviews-2026-10/PURPOSEFUL_TEMPLATES_DELIVERY_2026-10-22.md)
- [Premium visual redesign execution](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_IMPLEMENTATION_2026-10-22.md)
- [Premium visual delivery and limits](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_DELIVERY_2026-10-23.md)
- [Independent template visual review](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_REVIEW_2026-10-23.md)
- [Generated-image prompts and provenance](docs/PREMIUM_GENERATED_ASSETS_2026-10-22.json)
- [Purposeful templates execution plan](docs/archive/completed-reviews-2026-10/PURPOSEFUL_TEMPLATES_PLAN_2026-10-22.md)
- [Pricing](docs/PRICING.md)
- [Original code review](docs/archive/completed-reviews-2026-10/CODE_REVIEW_2026-10-19.md)
- [Frontend/customization plan](docs/archive/completed-reviews-2026-10/FRONTEND_UI_CUSTOMIZATION_PLAN_2026-10-19.md)
- [Implementation status](docs/archive/completed-reviews-2026-10/IMPLEMENTATION_STATUS_2026-10-19.md)
- [Session history](docs/SESSION.md) (older entries in [SESSION.md](SESSION.md))
