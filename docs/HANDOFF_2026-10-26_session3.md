# Handoff, 26 October 2026 (session 3)

Read this first. It supersedes `HANDOFF_2026-10-26_session2.md` where they differ.

## Owner direction (important)

The owner said: do not lower quality or compromise on anything; use free tools and automation wherever possible; add whatever is needed; the landing page must be outstanding, with animation (anime.js or better) and fast. They rely on the assistant's judgement and want it to "handle everything". Ask only for production-affecting changes and money.

## What shipped this session (all on `main`, live on flought.com)

- #20 restored the renewal-reminder and two-click cancel copy (evidence: both migrations applied, Cloudflare Worker `flought-jobs` posts to `/api/jobs/mail`, Dodo's API reference documents `PATCH /subscriptions/{id}` with `cancel_at_next_billing_date`; a failed cancel now says to contact us). Still unverified: one live cancel against a real Dodo subscription (needs a real payment).
- #18 Canvas, Motion, Press v2 templates. #17 refreshed Studio screenshots (since superseded by #21).
- #21 **Landing page rebuilt around motion** (anime.js 4.5.0, MIT, loaded lazily after idle, about 22 KB gzip, outside the homepage budget):
  - Hero: `HeroStage.tsx` is a live phone showing real-renderer captures (`public/hero/*.webp`, made with the visual-check harness at 2x): auto-scroll, circular wipe between five templates, pointer tilt, template name with "Use this template" link, dots and Pause (WCAG 2.2.2). The first frame ships as a 40 KB poster (`persona-start.webp`) with a head preload. Do not swap the poster's `src` right after load: it creates a new largest-paint candidate (the code deliberately only drifts the first view).
  - Headline lines rise out of clips and one stroke underlines the last line: CSS only (`motion.css`).
  - `motion/engine.ts` starts `hero.ts` and `effects.ts`: split-heading reveals (IntersectionObserver driven, not anime `onScroll`, because that did not fire reliably), cards dealt in, scroll-linked drift (`onScroll` sync), magnetic buttons, gallery tilt. Everything is gated by `prefers-reduced-motion` and by a `data-motion="on"` attribute that is only set after the library loads, so the page is complete and readable with no script.
  - "How it works" pins on large screens (>=1024 wide, >=820 tall) and follows the scroll; `StoryStage.tsx` has three real-renderer scenes (choose: five templates; personalize: one page recoloured through three real palettes, captures `persona-p1/p2.webp`; publish: address pill and Live badge).
  - Mobile: headline, summary, button and the phone fit the first screen; the template grid is a swipeable carousel; landing text is 13px or larger. Eyebrow labels and the 01/02/03 feature numbers were removed.
- #22 **CI and monitoring (free)**: `.github/workflows/ci.yml` (typecheck, lint, tests on every PR, Node 24, Linux), `uptime.yml` (hourly check of public pages and that the job endpoints refuse anonymous calls; a failed run emails the repo owner), `dependabot.yml`. Actions are pinned to commit SHAs (SonarCloud requires it). CI found a real Linux bug: `scripts/backup-*.mjs` built `file:///` URLs by hand; fixed with `pathToFileURL`.

## Measured

- Homepage JS 201,441 gzip bytes (cap 209,647). 625 tests (also green on Linux in CI).
- Lighthouse desktop 100/100/100/100. Mobile with real throttling (`--throttling-method=devtools`): performance 93, FCP and LCP 2.3 s. The default simulated mobile run scores about 80 because Lantern models the animated hero image pessimistically; trust the devtools run and real-user numbers (`/api/vitals`).

## Independent critique still open (Opus, after the first landing pass)

Done: mobile hero order, mobile carousel, pinned story with visible change, import before closing CTA, contrast of the disabled import button, four-column gallery on wide screens, clipped customization cards. Not done: serif accent lines for headings and section colours that follow the template on show; a hero phone that physically travels into the story section; gallery hover auto-scroll; marquee is decorative; footer is 32px off the column grid. These are the best next landing improvements.

## Next steps

1. `git fetch`; compare with `origin/main`.
2. Landing round 2 (list above), with real-renderer screenshots and an independent critique.
3. Template Stage 5 (Practice, Relay, Learn, Index, Launch); decide Corner/Club.
4. Owner-only, cannot be automated: one real payment, cancel and refund (verifies Dodo); fixed-fee legal review; Vercel Pro and Supabase Pro after first customers.
5. Free automation ideas not yet done: Sentry free tier (needs the owner's DSN), scheduled storage/DB backups through Actions (needs secrets in the repo), Lighthouse CI budget on PRs.

## Working notes

- The visual harness route (`src/app/studio/visual-check/page.tsx`, copy from `docs/original-templates-2026-10-24/visual-check-page-stage3.tsx.txt`) now also accepts `&palette=1|2` if you add the `recommendedPalettes` lines; remove the route before building and delete `.next/dev/types`.
- Never `git add docs`; stage by explicit path (untracked prototype folders must stay out).
- Use `python` heredocs with a helper that normalises CRLF; regex escapes in Python strings written to JS files are error-prone, prefer the Edit tool for those.
