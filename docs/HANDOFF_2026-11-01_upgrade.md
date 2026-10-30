# Handoff — landing and Studio upgrade (resume here after docs/HANDOFF_2026-10-31_session5.md)

Plan and findings: `docs/UPGRADE_AUDIT_2026-10-31.md` (Opus art-direction audit; sections A landing, B Studio top 10, C phased plan).

## Done and live
- Google sign-in enabled (`FLOUGHT_GOOGLE_AUTH_ENABLED=true`, Supabase Google provider on, `auth_google_ready()` true). The button reaches Google with the correct callback. A real Google login has not been completed by the assistant: the owner should try it once.
- #47 all 20 templates visible by default; #48 Studio phase 1 (share bar with live URL + Copy/Open, template card and real lockup on the start wall, "Editing <page> · @handle" row); #49 landing phase 1 (server-rendered wall of all 20 real renders with CSS-only profession chips, shared pricing source `src/lib/pricing/offerCopy.ts`, "All 20 templates", labels/footer cleanup, `qa-` handles out of the sitemap). Homepage JS 207,180 gzip (cap 209,647).

## Next (audit Phase 2/3)
Landing: "The Wall" hero (real renders large on a dark band, headline "A page as good as your work.", CTA "Claim your page", CSS-only motion, no anime.js), six Codex photo briefs, three checkable facts instead of testimonials, readable Studio close-ups; remove the style gallery from the homepage and server-render the how-it-works stepper to afford visuals; trace the Supabase chunk loaded on `/`.
Studio: first-publish "Published!" sheet, single Undo/Redo, always-visible plan/trial state, publish checklist, plainer tab names (Content / Design / Settings), "Change template" button on the preview, one bottom bar on mobile. Do not touch the freeform builder internals, frozen engine goldens, save-version/draft logic, billing logic.
Known small items: style/search filters on the template wall were dropped (profession chips only); "Avery Stone" repeats inside four baked `/visual-designs` images; QA accounts `+flt-t6a` and `+flt-authcheck-20261031` and page `qa-t6a-persona` still to delete.
