# Technical Architecture

The public site is intentionally short: home (hero, work, services, close), work, one services page (process and FAQ included), about, contact, privacy, terms, and 404. `/process` and `/services/:slug` redirect to `/services`. The particle field lives in the hero and morphs as that first viewport scrolls. The assistant is a floating button, not a homepage section.

This document details the rendering architecture, WebGL shaders, interactive controls, API pipelines, security headers, and accessibility/performance budgets for Flought (`flought.com`).

---

## 1. Visual Design System & Accessibility Tokens

Source stylesheet: [`src/styles/globals.css`](../src/styles/globals.css)

- **Color palette (`:root`):**
  - `--bg: #070709` (primary canvas)
  - `--surface: #0e0f13` & `--surface-elevated: #14161c`
  - `--ink: #f4f3ee` (primary copy), `--ink-secondary: #b0b2b9`, `--ink-muted: #9397a3` (contrast >= 4.5:1)
  - `--accent: #ff5b1f` (button fills with `--on-accent: #070709`, borders, and oversized display italics)
  - `--accent-text: #ff7b47` (calibrated brighter Signal Orange for `13px-16px` links, mono labels, list prefixes, and form validation errors so normal-sized text meets WCAG AA across `#070709` and `#14161c`)
  - `--rule: rgba(244, 243, 238, 0.11)` and `--rule-strong: rgba(244, 243, 238, 0.24)`
- **Typography (`src/app/layout.tsx` via `next/font/google`):**
  - Display: `Space Grotesk` (`--font-display`)
  - Body: `Geist` (`--font-sans`), default `body` size `1.125rem` (`18px`), line height `1.65`
  - Editorial italic accent: `Newsreader` (`--font-serif`, italic only, `preload: false`)
  - Metadata & UI indices: `Geist Mono` (`--font-mono`, `preload: false`), minimum label size `13px` across rendered chrome
- **Reduced Motion (`prefers-reduced-motion: reduce`):**
  - Global CSS sets animation and transition durations to `0.01ms`.
  - Motion components (`Preloader`, `CustomCursor`, `ChaosStorySection`, `BrowserFrame`, `FooterFinale`, `MotionPrimitives`, `SmoothScroll`) check `useReducedMotion()` and swap heavy animation/WebGL layers cleanly for static high-contrast equivalents.

---

## 2. WebGL & Motion Pipeline

All WebGL components are loaded dynamically with `ssr: false` so SSR HTML renders immediately with zero Three.js hydration blockers.

### 2.1 Hero & Story Morph (`ChaosToSignalCanvas.tsx` + `particleShapes.ts`)

- **Buffer synthesis (`buildParticleBuffers` in `src/components/webgl/particleShapes.ts`):**
  - Deterministic PRNG (`createRng(20261205)`) creates 5 aligned 3D coordinate targets for `count` particles:
    1. `chaos`: wide 3D noise cloud
    2. `knot`: 3D trefoil / Lissajous tangle
    3. `pulse`: concentric incident-alert ripple rings and center beacon
    4. `streamlines`: laminar horizontal parallel ribbons
    5. `browser`: structured architectural window outline
- **Scroll choreography (`src/components/HeroStage.tsx`):**
  - The WebGL canvas fills the hero only. Scrolling that first viewport drives `stageProgress` from chaos toward flowing lines. There is no pinned chapter sequence.
  - `prefers-reduced-motion` skips the canvas and shows a static accent gradient. Mobile uses fewer particles.
- **Shaders & GPU Load Management:**
  - Custom GLSL vertex shader mixes `position -> aKnot -> aPulse -> aStream -> aBrowser` via `easeInOutCubic` inside the `uStage` uniform, overlays cursor gravity-well attraction (`uMouse`, `uMouseActive`), and clamps `gl_PointSize`.
  - Mounts after an initial short delay (`60ms` desktop, `280ms` mobile) with `48,000` points on desktop and `6,500` scaled points on mobile so HTML `<h1>` and CTA paint cleanly first.
  - `IntersectionObserver` toggles `<Canvas frameloop>` between `'always'` and `'demand'` outside the viewport.

### 2.2 Selected Work Showcase (`WorkHorizontalGallery.tsx`, `BrowserFrame.tsx`, `WebGLWorkPlane.tsx`)

- CSS horizontal snap-scroll carousel (`snap-x snap-mandatory overflow-x-auto scroll-smooth`) showing **one complete build per screen** across `BUILDS`, paired with:
  - Previous/Next controls and `01..04` jump strip
  - `ArrowLeft` / `ArrowRight` keyboard navigation
- `BrowserFrame` wraps each `16:10` screenshot in minimal dark browser chrome with a custom cursor label (`data-cursor="view"`) and optional italic margin annotation.
- `WebGLWorkPlane` renders a crisp prioritized Next `<Image>` (`object-contain`) immediately for LCP/zero-flash display and lazily mounts the GLSL RGB-shift / radial ripple hover `<Canvas>` (`containUv`) only on fine-pointer devices (`(pointer: fine)`) after pointer hover begins.

### 2.3 Particle Finale Wordmark (`FooterWordmarkCanvas.tsx`)

- Offscreen 2D canvas samples pixel coordinates of the `FLOUGHT` wordmark (`Space Grotesk`), highlights the initial `F` in Signal Orange (`#FF5B1F`), and maps sampled targets against scattered starting chaos.
- Forms on scroll visibility (`IntersectionObserver`), gently shimmers with `uTime`, and pushes particles radially away from the user pointer.

### 2.4 Chrome, Cursor, and Smooth Scroll

- **`Preloader.tsx`**: Runs once per browser session on `/` (`sessionStorage` key `flought-preloaded`), animating a `000 -> 100` progress sweep over `680ms` before sliding upward. Includes an immediate `Skip` button.
- **`SmoothScroll.tsx`**: Initializes `Lenis` (`lerp: 0.1`), syncs with `gsap.ticker` and `ScrollTrigger.update()`, and cancels cleanly on unmount or reduced motion.
- **`PageTransition.tsx`**: Provides `TransitionLink` and `PageTransitionProvider` with subtle route transitions.
- **`CustomCursor.tsx`**: Active only on `(pointer: fine)` when reduced motion is off; switches between a spring dot, hover ring, and rounded pill label (`data-cursor="view"`).

---

## 3. Capabilities Simulations (`ExpandableServicesList.tsx`)

- Accordion list of the 5 studio services on `/`. Hovering or focusing any service row updates the desktop sticky preview card (`ServiceSimulation`) with 4-step domain animations:
  - `ai-automation`: `INBOX -> REPLY -> SHEET -> BOOKED` flow
  - `websites-redesigns`: `NAV / BRAND -> HERO -> SEO + SCHEMA -> BOOK FORM` wireframe sequence
  - `mvps-web-apps`: milestone stack (`READY` / `QUEUED`)
  - `ai-training`: PII redaction -> prompt playbook pipeline
  - `it-incident-consulting`: timestamped `03:02 -> 03:24` P1 outage timeline

---

## 4. Backend Endpoints & Form Handling

Zero database is required. Only two server entry points exist:

### 4.1 `/api/assistant` (`src/app/api/assistant/route.ts`)

Supports two `POST` modes discriminated by `body.mode`:

1. **Chat mode (`mode: 'chat'` or default):**
   - Rate-limited to `12` requests per `10` minutes per hashed IP bucket (`SHA-256` with `RATE_LIMIT_SALT`).
   - Validates `messages` via `validateChatMessages`: `1..12` messages, valid `'user' | 'assistant'` roles, trimmed non-empty strings `<= 600` chars, last message must be `'user'`.
   - Builds a strict studio-only system prompt (`buildAssistantSystemPrompt`) explicitly forbidding invented prices, testimonials, clients, or em-dashes/en-dashes.
   - Calls OpenAI (`OPENAI_API_KEY`) -> Anthropic (`ANTHROPIC_API_KEY`) -> `deterministicFallbackReply` (`provider: 'site-index'`) in fallback order.

2. **Lead handoff mode (`mode: 'lead'`):**
   - Validates `{ name, email, need, honeypot }` via `validateContactSubmission`.
   - Trapped honeypot inputs return HTTP `200` `{ ok: true }` silently without sending mail.
   - Rate-limited to `5` requests per `15` minutes per hashed IP bucket.
   - Escapes all HTML characters (`escapeHtml`) and delivers email to `CONTACT_TO_EMAIL` (`hello@flought.com`) via Resend (`https://api.resend.com/emails`) with `reply_to` set to the submitter email.

### 4.2 Contact Form Server Action (`src/app/contact/actions.ts`)

- `submitContactForm` processes `FormData` fields: `name`, `email`, `businessWebsite`, `service`, `budgetRange`, `message`, and honeypot `companyFax`.
- Enforces client/server validation (`validateContactSubmission` in `src/lib/contact.ts`), `http:` / `https:` URL protocol filtering, `5` requests per `15`-minute IP bucket rate limiting, HTML entity escaping, and Resend API delivery.

---

## 5. Security & Next.js Configuration (`next.config.ts`)

- Sets baseline security headers on all routes (`/(.*)`):
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `X-Frame-Options: DENY`
- Enforces `Content-Security-Policy` allowing `'self'`, `'unsafe-inline'`, and `https://va.vercel-scripts.com` for scripts, `https://vitals.vercel-insights.com` for analytics telemetry, `object-src 'none'`, `form-action 'self'`, and `frame-ancestors 'none'`.
- Configured image optimization (`formats: ['image/avif', 'image/webp']`) with strict `localPatterns` rejecting unpermitted query parameters.

---

## 6. Legacy Repository Notes

The `scripts/auth-cutover/` and `scripts/rls-check/` folders remain unused utilities from the pre-rebuild repository; the active studio application does not depend on Supabase or those helper scripts. Only `scripts/styles.mjs` and `scripts/dev.mjs` are invoked by npm scripts.
