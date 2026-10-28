# Stage 4 local cleanup

Base: Claude's committed `feat/stage4-templates` head `0d80ed6`. All eighteen designs and thumbnails are reused.

- Shared header/card primitives replace duplicated Stage 4 markup. A temporary before/after harness compared 960 SSR cases byte-for-byte; no markup differences were found. The harness did not regenerate frozen fixtures.
- Scoped card variables replace ten-template CSS specificity overrides. The shared reset retains its original fallback values; legacy and Stage 2/3 render guards pass.
- Membership Sets, readonly props and the duplicate Practice selector address visible maintainability annotations.
- The gift-code grant assertion supports LF/CRLF while continuing to reject anonymous, service-role and mixed-role grants.
- Focused cleanup verification: 33/33 tests; full typecheck and ESLint pass. Independent specification and quality reviews found no actionable P1/P2 issue.
- Fresh integration verification: 200/200 tests for all eighteen starters/restyles, sparse and creator content, trial editing, comparison, Cancel/Apply, five-step undo, private/failed saves, data isolation, authentication/media and immutable render guards.
- Actual-browser verification: all eighteen designs in finished, minimum and different-creator states at 375 and 1440px. No horizontal overflow or failed images; independent capture review found no visible overlap/clipping or empty-image-box issue. Gallery thumbnails/full previews all load, one renderer per dialog, Escape restores focus. Further breakpoint checks and production measurement are in the final handoff.

## External quality gate

PR #12's last visible SonarCloud result remains 4.4% duplication (limit 3%) and Security C (required A). The security rule is absent from the 50 exposed GitHub annotations. The report requires access the user does not have; they explicitly authorized continuing local work. These changes have not been rerun through the remote gate. No Security A, final duplication percentage or passing CI gate is claimed. No analysis exclusions or threshold changes were introduced.

No merges, deployment, dependencies, migrations, live-service configuration or golden hash updates are included. The original checkout and Claude worktrees remain untouched.
