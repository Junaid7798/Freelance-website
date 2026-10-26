Continue Flought from where we left off. Do not redo research or committed work.

Trigger: when the owner says "start session", do this.

1. Read docs/HANDOFF_2026-10-26_session3.md first, then docs/HANDOFF_2026-10-26_session2.md, docs/STATUS_2026-10-25.md, docs/DECISIONS_2026-10-24.md, the last entry of SESSION.md, then your memory notes. Run `git fetch`, `git status`, `git branch --show-current`, `git log --oneline -8` and `git log --oneline -5 origin/main`. Compare with origin/main, never with local main. Expect main at 8d86eb2 (or later) with nothing unpushed.
2. Rules: never print or commit secrets or .env; no production change (Supabase, Vercel, DNS, Dodo, Resend, a merge to main) without showing me the exact change first; no Free tier, lifetime pass or pre-sale; real renderer output only; never kill processes by image name (stop servers by PID from the port). Haiku for read-only lookups, Sonnet for building, Opus only for art direction, design critique and independent review; check sub-agent claims against the code. Follow the Ponytail discipline in AGENTS.md.
3. Verify the baseline: npm test (625), npm run typecheck, npx eslint --ignore-pattern ".claude/**". After any build or dev run, `git checkout -- src/app/globals.css`.
4. The owner has delegated decisions to your judgement (they cannot judge design or infrastructure). Do not ask for sign-off on routine work; still show exact production changes (migrations, DNS, env, payments) and ask only for those.
5. Then continue the backlog in the handoff order: landing round 2 (see the session 3 handoff), template Stage 5 (Practice, Relay, Learn, Index, Launch), performance items, Sonar smells. Never lower quality; use free tools and automation.
6. Keep answers short and plain. Say what you could not verify. At the end update SESSION.md, the handoff and memory, and give me the next prompt.
