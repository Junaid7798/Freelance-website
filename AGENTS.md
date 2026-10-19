<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project runtime and verification

- Use Node 24+; shared profiles, lead capture and media require a persistent `FLOUGHT_DATA_DIR` (default `.data/`). Never delete that directory as build cleanup.
- Edit `src/styles/globals.css`; `src/app/globals.css` is generated. Use `npm run dev` / `npm run build` so the installed Tailwind compiler runs. Custom Turbopack CSS loaders failed worker startup on this Windows environment.
- Run `npm test`, `npm run typecheck`, and `npm run lint`. Tests use Node's test runner and CommonJS harness files; no extra test dependency is needed.
- Profile owner cookies authorize writes and lead export. Public rendering/metadata must read shared published records, never browser drafts. Keep new draft changes private until Publish.
- Keep generic Studio button selectors low in specificity; the preview exclusion belongs inside `:where(...)`. Otherwise generic button rules override primary actions and selected states. Check the toolbar at 320px as well as 375px after layout changes.
- Flought Light is the named default for new blank profiles and explicit theme reset. Brand chrome must never replace existing saved creator themes. Normalize gallery themes through `validateTheme` so previews and saved drafts agree.
- Public landing draft writes use `profileDraftStorage`; importing the full recovery/demo storage module pulls unrelated fixtures into the initial bundle. Keep landing example descriptors and required presets separate from the full catalogs.
