# Handoff — landing and Studio upgrade (HISTORY: the owner decision below was done in session 6, see docs/HANDOFF_2026-11-01_session6.md)

## OWNER DECISION (2026-10-31, after seeing the live landing page) — do this FIRST next session
The full 20-template wall on the landing page "does not look good". New direction:
1. **Templates get their own section/page** (`/templates`): the full library with the profession chips, style filters and search that existed before, the preview dialog and the "Use" action. Add it to the navbar ("Templates" link goes there), the footer, the sitemap and the `/for/*` pages' CTAs. Studio's "Change template" can link there too.
2. **The landing page becomes a showcase of what Flought can do**, not a catalogue: a short curated strip (about 4 to 6 of the best real renders, e.g. Persona, Frame, Sound, Gather, Corner, Launch) with a "See all 20 templates" link to `/templates`, plus the product story (build, shape, publish), proof, pricing and FAQ. Remove the long wall and the "Find your point of view" block (four near-identical "Avery Stone" cards) from the landing.
3. Keep: server-rendered real renders only (no mockups), CSS-only motion, homepage JS under 209,647 gzip (currently 207,180; moving the wall off the landing frees budget), shared pricing source `src/lib/pricing/offerCopy.ts`, "All 20 templates" copy, the qa- sitemap exclusion.
4. Then continue the audit's "Wall" hero direction (see `docs/UPGRADE_AUDIT_2026-10-31.md`): headline "A page as good as your work.", CTA "Claim your page", real renders large on a dark band.
Observed on the live page (full-page screenshot at 1920px): very long page, the template wall dominates it, the style cards repeat the same demo person, and the hero visual is a small card. A good landing page here should be roughly 5 short sections.

Plan and findings: `docs/UPGRADE_AUDIT_2026-10-31.md` (Opus art-direction audit; sections A landing, B Studio top 10, C phased plan).

## Done and live
- Google sign-in enabled (`FLOUGHT_GOOGLE_AUTH_ENABLED=true`, Supabase Google provider on, `auth_google_ready()` true). The button reaches Google with the correct callback. A real Google login has not been completed by the assistant: the owner should try it once.
- #47 all 20 templates visible by default; #48 Studio phase 1 (share bar with live URL + Copy/Open, template card and real lockup on the start wall, "Editing <page> · @handle" row); #49 landing phase 1 (server-rendered wall of all 20 real renders with CSS-only profession chips, shared pricing source `src/lib/pricing/offerCopy.ts`, "All 20 templates", labels/footer cleanup, `qa-` handles out of the sitemap). Homepage JS 207,180 gzip (cap 209,647).

## Next (audit Phase 2/3)
Landing: "The Wall" hero (real renders large on a dark band, headline "A page as good as your work.", CTA "Claim your page", CSS-only motion, no anime.js), six Codex photo briefs, three checkable facts instead of testimonials, readable Studio close-ups; remove the style gallery from the homepage and server-render the how-it-works stepper to afford visuals; trace the Supabase chunk loaded on `/`.
Studio: first-publish "Published!" sheet, single Undo/Redo, always-visible plan/trial state, publish checklist, plainer tab names (Content / Design / Settings), "Change template" button on the preview, one bottom bar on mobile. Do not touch the freeform builder internals, frozen engine goldens, save-version/draft logic, billing logic.
Known small items: style/search filters on the template wall were dropped (profession chips only); "Avery Stone" repeats inside four baked `/visual-designs` images; QA accounts `+flt-t6a` and `+flt-authcheck-20261031` and page `qa-t6a-persona` still to delete.
