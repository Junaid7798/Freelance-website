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
- For cleanup, apply the [Ponytail workflow](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md): trace consumers first, prefer the smallest complete change, and preserve validation, security, error handling and accessibility. No Ponytail runtime dependency is needed.
- Studio writer compatibility is page-wide. A 426 response must block queued saves even after a profile switch; a reload handoff must preserve a new unsaved draft without changing ordinary blank-creation behavior. Keep `MIN_WRITER_VERSION=0` until readers and SQL are ready, then raise it with the first new writer release.
- Product relationship validation is independent of optional display details. Missing or malformed present product metadata retains affiliate protection; never turn it into an undisclosed ordinary link because a price or image is invalid.
- Optional legacy rendering must preserve React `useId` paths as well as visible markup. Adding an unconditional null disclosure component beside existing blocks changes descendant form IDs; branch within the existing block slot and verify frozen hashes without regenerating them.
