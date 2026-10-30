<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project runtime and verification

- Use Node 24+; shared profiles, lead capture and media require a persistent `FLOUGHT_DATA_DIR` (default `.data/`). An explicitly configured value must be an absolute path. Never delete that directory as build cleanup.
- Edit `src/styles/globals.css`; `src/app/globals.css` is generated. Use `npm run dev` / `npm run build` so the installed Tailwind compiler runs. Custom Turbopack CSS loaders failed worker startup on this Windows environment.
- Removing a temporary route can leave stale imports under `.next/dev/types`. Stop the dev server and clear only that generated type directory before the final build; never clear persistent data to resolve generated-type errors.
- Run `npm test`, `npm run typecheck`, and `npm run lint`. Tests use Node's test runner and CommonJS harness files; no extra test dependency is needed.
- Profile owner cookies authorize writes and lead export. Public rendering/metadata must read shared published records, never browser drafts. Keep new draft changes private until Publish.
- Keep generic Studio button selectors low in specificity; the preview exclusion belongs inside `:where(...)`. Otherwise generic button rules override primary actions and selected states. Check the toolbar at 320px as well as 375px after layout changes.
- Flought Light is the named default for new blank profiles and explicit theme reset. Brand chrome must never replace existing saved creator themes. Normalize gallery themes through `validateTheme` so previews and saved drafts agree.
- Browser draft writes use `profileDraftStorage`; importing the full recovery/demo storage module pulls unrelated fixtures into the initial bundle.
- Template browsing metadata must remain separate from full demonstration fixtures. New drafts accept only the selected template's declared user fields; example identities, destinations, prices, dates, addresses and media identifiers never enter starters.
- Template quality requires visual review of finished, minimal and creator-owned content states. Use purpose-matched imagery and distinct compositions; increasing template count or passing functional tests does not establish visual acceptance. Give preview avatars, covers and block imagery separate roles rather than reusing one image throughout.
- Preserve optional theme semantics: absent `contentLayout` retains legacy rendering; absent `coverImageUrl` uses legacy fallback, while `coverImageUrl: ''` explicitly clears the cover through validation, persistence, restyling and appearance undo.
- `scripts/styles.mjs` uses `@tailwindcss/node` and `@tailwindcss/oxide`, currently supplied transitively by `@tailwindcss/turbopack`. Keep that dependency until the compiler packages are explicitly declared; absence of a direct import does not make it unused.
- Billing runs through Supabase RPCs. SQLite billing models under `tests/fixtures/billing/` are test references, not an application backend or proof that PostgreSQL migrations behave correctly.
- Legacy engine goldens use frozen profiles in `tests/fixtures/engine-legacy-profiles.json`; never regenerate their recorded hashes for a redesign. Opt in through an explicitly registered `composition` revision and keep legacy defaults versioned.
- An image error may occur before hydration when a cached request has failed. New engine images check `complete` and `naturalWidth` in a URL-bound callback ref as well as handling `onError`; do not remove that mount check.
- Measure the homepage's hard JavaScript cap against both its prerendered shell and served HTML. Zero font preloads does not mean zero font cost: report CSS-referenced font files separately from JavaScript and distinguish asset inventory from observed transfer.
- For cleanup, apply the [Ponytail workflow](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md): trace consumers first, prefer the smallest complete change, and preserve validation, security, error handling and accessibility. No Ponytail runtime dependency is needed.
- Studio writer compatibility is page-wide. A 426 response must block queued saves even after a profile switch; a reload handoff must preserve a new unsaved draft without changing ordinary blank-creation behavior. Keep `MIN_WRITER_VERSION=0` until readers and SQL are ready, then raise it with the first new writer release.
- Product relationship validation is independent of optional display details. Missing or malformed present product metadata retains affiliate protection; never turn it into an undisclosed ordinary link because a price or image is invalid.
- Optional legacy rendering must preserve React `useId` paths as well as visible markup. Adding an unconditional null disclosure component beside existing blocks changes descendant form IDs; branch within the existing block slot and verify frozen hashes without regenerating them.
- Visual-system families own their material tokens; keep explicit creator overrides separate from computed surface/line defaults. Test controls in the actual embedded preview as well as public rendering. Renderer download failures must retain the editor and respect saved visibility flags.
- Native dialogs with an `onClose` parent handler must survive Strict Mode effect replay: closing in effect cleanup dismisses the freshly opened dialog. Preserve the original opener, show only when closed, and let explicit close or DOM removal end the modal.
- Reset inherited `.profile-link-card:hover` transforms/filters inside opt-in visual renderers before adding gated feedback. A reduced transition duration alone still leaves the legacy hover transform active; verify computed styles in public, preview and reduced-effects modes.
- Renderer captures must wait for hydration and cached-image fallback, not only image completion. Move the pointer outside cards before measuring geometry so hover transforms do not appear as layout errors. Keep shared narrow-grid rules in the layout layer rather than depending on another family's CSS.
- Icon changes must also update `src/app/favicon.ico`: Next emits it independently of metadata SVG links, so leaving the starter file creates inconsistent browser marks. Put extra static brand assets under reserved `/assets/` rather than introducing a root filename that can shadow a creator handle.
- Public offer copy uses `getPublicOffer` and existing checkout/entitlement limits. Audience pages are static, so changing offer flags requires a rebuild. Preserve legacy domain records/APIs when removing a public promotion.
- Shared brand lockups need a visible text fallback in forced-colors mode. Size narrow Studio toolbar columns from the actual lockup rather than a fixed legacy logo width.
- This Next version rejects local `next/image` query strings by default, including during production SSR. Versioned captures require exact `images.localPatterns` pathname/search entries; keep unrelated queries disallowed and verify served HTML for Suspense recovery errors.
- Verified-account ownership uses `verifiedAccount` in `src/lib/auth/server.ts`; do not reintroduce `email_confirmed_at` permission gates in authorization paths.
