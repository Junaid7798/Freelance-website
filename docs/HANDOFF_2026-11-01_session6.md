# Handoff — end of session 6 (resume here)

Start a new session with "start session". Read this file first, then `docs/UPGRADE_AUDIT_2026-10-31.md` (section B, Studio top 10) and `AGENTS.md`. `docs/HANDOFF_2026-11-01_upgrade.md` is now history; its OWNER DECISION is done.

## Done and live on flought.com (verified with Playwright against production)
- **#51 `/templates`** — static page, 20 real renders, search, "Made for" and "Look" chips (CSS only), preview dialog, Use buttons, "Clear filters" only when filtered. Linked from the navbar (Templates), footer, sitemap, vitals routes, pricing, the hero, the story, the final CTA and every `/for/*` page. The old 20-template wall and the four-style gallery ("Avery Stone" ×4) are gone from the landing; `StyleGallery`, `VisualDesignConfigurator`, `visual-collection.css` and its test were deleted (Studio still has the style images in `public/visual-designs`).
- **#52 "The Wall" hero** — "A page as good as *your work.*", a plain GET claim form to `/studio?new=1&handle=`, five real renders (Sound, Persona, Frame, Gather, Corner) hung straight on an ink band with wall labels, three checkable facts (no testimonials). CSS-only entrance motion; the centre/LCP image only translates; reduced motion is static. The strip below it now shows six different templates (Journal, Motion, Market, Practice, Learn, Relay) so it does not repeat the hero. `HeroShowcase` removed.
- Landing is now: hero wall, proof row, strip + "See all 20 templates", how it works (still the client stepper), plans + FAQ, final CTA, Linktree importer.
- **Production DB:** migration `20261101000300_reserve_templates_handle.sql` applied through the Supabase MCP (function replace only; no profile used the handle). Supabase's own version stamp differs from the file prefix, as with earlier ones.
- Homepage JS 204,680 gzip (cap 209,647). 1439 tests pass.

## Next
1. **Opus items not done:** Studio screenshot in "How it works" is unreadable on mobile (use 3 readable crops, or a server-rendered CSS stepper to drop the client `PublishingStory`); the "Already have a Linktree?" accordion sits alone under the final CTA (fold it into the FAQ); "available now / coming soon" is said three times in the plans section; /templates ends on a weak small link (reuse the final CTA band); the wall renders are 390px wide (re-capture at 2x with the real renderer for retina); six Codex photo briefs in the audit are untouched.
2. **Studio top 10** from the audit, in order: #4 Published sheet, #5 single Undo/Redo, #6 plan/trial chip, #9 "Change template" on the preview (link it to `/templates`), then #7, #8, #10. Do not touch the freeform builder internals, engine goldens, save/draft logic or billing logic.
3. Small known items: nav "Open Studio" button colour differs between pages; trial wording on /pricing; QA accounts `+flt-t6a` and `+flt-authcheck-20261031` and page `qa-t6a-persona` still to delete (needs owner go-ahead); first-publish "Avery Stone" remains inside `/visual-designs` images.

## Gotchas learned this session
- **Never run `npm ci` or `npm install` in a worktree whose `node_modules` is a junction.** It wipes the shared target. I emptied `17-10 something/node_modules` this way and restored it with `npm ci` there; `fix-auth-ux` now has its own real `node_modules` (Turbopack also refuses a junction: "Could not find the Next.js package"). In Git Bash, `cmd /c` is mangled by path conversion; use PowerShell or `MSYS_NO_PATHCONV=1`.
- A local production check needs `NEXT_PUBLIC_SITE_URL=http://localhost:3100 npm run build` and then **kill and restart `next start`** after every rebuild; a stale server serves HTML that points at CSS chunks that no longer exist (500 text/plain, an unstyled page). Stop by PID (`Get-CimInstance Win32_Process`), never by image name.
- Pass `MSYS_NO_PATHCONV=1` when giving a leading-slash argument ("/") to a node script in Git Bash.
- The test helper calls components as plain functions, so components need default props (`= {}`) when tests call them with no arguments.
- Cache Components is on: reading `searchParams` in a page makes it dynamic (`◐`). `/templates` reads none and the preview host marks `?template=` in the browser, so it stays static (`○`).
- Screenshot kit: scratchpad `pw/` has `shots.mjs` (five widths, full page), `interact.mjs` (filters, search, dialog), `clip2.mjs`; reinstall with `npm i playwright-core@1.49.1`, Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`.
