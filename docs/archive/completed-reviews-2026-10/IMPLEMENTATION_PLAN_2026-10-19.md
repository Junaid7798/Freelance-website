# Review fixes and creator editor implementation plan

Approved scope: all 30 code-review findings and the frontend/customization roadmap. Preserve the existing identity and layouts. Use installed dependencies and Node's built-in SQLite; no external service or dependency installation is planned.

Architecture: a shared SQLite store on a persistent Node server holds profiles, drafts, publication revisions, lead submissions and owner capability hashes. A secure HTTP-only session cookie authorizes creator mutations and lead export. Public pages and metadata read the same published profile. Assets are validated raster uploads served from the configured data directory. Local storage is draft recovery only. Node 24+ and a persistent data directory are required; managed cloud deployment/account recovery are separate deployment choices.

- [x] Establish regression helpers, shared validation/handle rules, and profile API contracts.
- [x] Implement shared profile publication, ownership checks, lead capture/export, durable image upload and consistent metadata.
- [x] Fix importer error handling/normalization/avatar/timeout, link navigation/UTMs and pixel/referrer behavior.
- [x] Unify profile rendering and working theme controls; fix dates/hours/media/forms and responsive preview.
- [x] Rebuild Studio as Content / Appearance / Settings with mobile Edit/Preview, ordering/undo, uploads and truthful save states.
- [x] Integrate active-profile analytics, remove fake subscribers, fix frontend font/media/loading issues and lint failures.
- [x] Run meaningful regressions, full typecheck/lint/build; inspect desktop/mobile, repair observed failures, review security/data-loss boundaries.
- [x] Update issue disposition, deployment instructions and SESSION.md with completed work and any remaining limitations.

File boundaries: root owns shared types/validation/server/store/API/client adapters/analytics/config; import agent owns scrape/navigation/pixels/audit; profile agent owns archetypes/shared public components/theme helpers/hours; Studio agent owns editor and customization components. Coordinate shared exports before edits.

Final corrections from browser/independent review: keep identity disclosure open while typing; replace an invalid import route; move subscribers atomically on handle changes; distinguish a published version from a saved draft; suppress preview click telemetry; make card-size choices visible; establish the owner cookie even for a fresh blank page. Build tooling changed to direct installed Tailwind compilation after the custom Turbopack CSS worker consistently failed on Windows.

Verification uses Node's built-in test runner and installed TypeScript/React. Test persistence across independent clients, ownership isolation, save failure, malformed input, imported URL forms, UTMs, timezone/overnight boundaries and every renderer's required blocks. New implementation modules stay below 200 lines. No deployment, billing purchase, remote account creation, arbitrary CSS editor, or marketplace is included.
