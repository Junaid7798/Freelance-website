# Flought Performance and Release Verification Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release only verified account, commercial and public-profile journeys, and optimize measured bottlenecks without undoing the approved design.

**Architecture:** Use the existing Node unit/API harness for logic, real isolated service integrations for access policies/lifecycles and a recorded manual browser/device matrix. Compare lab runs on the same deployed build/environment; field telemetry remains a separate distribution with sample counts.

**Tech Stack:** Existing npm scripts and browser tools; optional Lighthouse/Playwright tooling only after approval if not already available; PSI/CrUX and native assistive technology for appropriate checks.

---

## Chunk 1: Regression and integration gates

**Create:** `docs/verification/launch-matrix.md`, `docs/verification/performance-baseline.md`, `docs/verification/release-evidence.md`; add focused tests from each phase, not an implementation-mirroring mega-test.

- [ ] Before source work, record Node/Next versions and the regression baseline (308 tests pass as of 20 October 2026). Preserve the original ownership, publication, recovery, import, schedule, media, renderer and light-brand regressions. The browser/device matrix rows below were not run in this pass — leave them unchecked until recorded evidence exists.
- [ ] After each meaningful change run focused tests, typecheck and lint. At every phase exit run `rtk proxy npm test`, `rtk proxy npm run typecheck`, `rtk proxy npm run lint`, `rtk proxy npm run build`; expected: no new warnings, errors, failures or skipped required checks.
- [ ] Test real RLS/storage policies using anonymous and two authenticated identities, not only server mocks. Test migrations/restore, single-writer cutover, tenant caches and webhook/founder concurrency against isolated persistent state.
- [ ] Verify production bundle/server boundaries: no secret/service credentials in browser output, no fixture history beside real data, no paid privilege from client JSON or success redirects. Record failures with synthetic identities and redacted evidence.
- [ ] Exercise outage/expiry conditions: interrupted sign-in, stale editor revision, failed upload, database unavailable, duplicate signup, mail outage, webhook delay, pending certificate and API quota exhaustion. Confirm clear retryable UI without false success.

## Chunk 2: Browser, device and accessibility matrix

| Surface | Required journey |
| --- | --- |
| Current Chrome/Edge/Firefox/Safari desktop | Sign-in, claim, edit, save, publish, public metadata, export and account isolation |
| iOS Safari / Android Chrome | Sign-in return, image upload/crop, narrow toolbar, edit/preview, subscriber collection and native fallback |
| 320/375/430/768/1366px | Home/gallery, Studio, pricing, audience, billing/domain/errors without horizontal overflow |
| Keyboard only | Menu focus/Escape, gallery layout/theme, complete editor, forms, dialogs and visible focus |
| NVDA + Firefox/Chrome; VoiceOver + Safari | Names/selected states, validation, save status, reading/focus order and dynamic announcements |
| OS reduced motion; zoom/reflow | Static usable scenes, no hidden actions, meaningful state feedback, readable controls |
| Physical iOS/Android in relevant in-app browsers | Supported Instagram/Spotify/YouTube handoff plus normal web fallback |

- [ ] Record available browser versions/device/OS and a pass/fail/not-run result for each applicable row; do not mark an unavailable physical device or screen reader as passed.
- [ ] Run Free and paid staging journeys, preserving the light brand and existing dark creator themes. Verify 320px Save/Publish status and all failure/loading/empty states after account controls are added.
- [ ] Check WCAG 2.2 AA-relevant keyboard/focus, text/non-text contrast, 200% zoom, 320 CSS-pixel reflow, names and target sizing. Automated checks supplement manual results; do not claim certification.
- [ ] Verify actual ad-vendor test delivery separately with authorized test accounts/consent configuration. Keep preview telemetry off; provider SDK initialization tests alone are not delivery evidence.
- [ ] Save a small final desktop/mobile screenshot packet and review both together. Apply focused repairs, then confirm; no unbounded redesign loop or new decorative animation scope.

## Chunk 3: Measure first, then optimize

**Existing tools/files:** `scripts/measure-home.mjs`, `docs/brand-baseline.json`, `docs/brand-after.json`, Next build output, browser network/performance tools and deployed PSI/CrUX integrations when available.

- [ ] Capture cold/warm mobile and desktop baselines for the deployed home, Studio and four representative published layouts. Use the same build, strategy/network/CPU conditions and cache policy for comparisons; save at least three lab runs and report variability.
- [ ] Record actual transfer sizes, request waterfalls, image/font discovery, LCP element, main-thread tasks and layout shifts. The current declared gzip asset comparison is an asset budget signal, not loading-time evidence.
- [ ] Prioritize the measured cause: optimize above-fold image size/discovery, reduce unnecessary renderer/preset/fixture imports, keep importer/optional media lazy, trim unused CSS, reserve dimensions and bound hydration work. Change one cause at a time and verify behavior after each change.
- [ ] Keep the approved typography, profile artwork and interactions unless a measured issue requires adjustment. Do not add a CDN/image/analytics library or swap frameworks from a speculative benchmark.
- [ ] Use a provisional budget of no more than 10% unexplained growth in declared JS or CSS gzip against the completed light-brand baseline (197,233 / 13,795 bytes). Explain and approve justified service/UI additions; this is a review threshold, not a field-performance guarantee.
- [ ] Evaluate field p75 LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 by device with an explicit observation window/sample count. A new/low-traffic origin may have no CrUX result; report insufficient data rather than a passing score.
- [ ] Recheck all changed journeys and compare measurements to baseline. Document remaining bottlenecks and evidence; avoid “faster” claims based only on a smaller bundle or one lab run.

## Chunk 4: Staged launch and handoff

- [ ] Confirm data restore, owner recovery, sender/DNS verification, service quotas, redacted monitoring and relevant commercial gates. Review an actual staging result and prepared rollback/runbook before requesting the final external launch approval.
- [ ] Release Free to a small beta first; observe real errors, account completion, storage and job lag. Keep paid checkout disabled until the complete Pro gate and provider setup are ready.
- [ ] For paid rollout, verify live configuration with the approved provider's safe supported procedure. The user completes consequential live purchases/agreements where required; never use a real charge merely as an automated smoke test.
- [ ] Monitor failed saves, auth callbacks, rejected private access, subscriber persistence, mail lag, domain verification and webhook processing. Freeze rollout on material data/ownership/payment failures and use the tested recovery procedure.
- [ ] Update README, completed phase checkboxes, actual metric evidence and dated `SESSION.md`. Record exact outstanding checks, then stop temporary servers/reset viewport overrides without deleting `.data`.

**Done means:** applicable required checks have concrete evidence, unmet checks are reported honestly, no new warning/error remains, and external services are activated only within the final authorized release scope.
