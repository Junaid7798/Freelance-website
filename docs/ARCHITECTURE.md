# Technical Architecture

This document details the Refined Obsidian Studio visual system, layout architecture, interactive components, API pipelines, security headers, and accessibility budgets for Flought (`flought.com`).

---

## 1. Visual Design System & Accessibility Tokens

Source stylesheet: [`src/styles/globals.css`](../src/styles/globals.css)

- **Color palette (`:root`):**
  - `--bg: #070709` (obsidian canvas)
  - `--surface: #0e1015`, `--surface-elevated: #151820`, `--surface-glass: rgba(14, 16, 21, 0.78)`
  - `--ink: #f4f3ee`, `--ink-secondary: #b5b8c2`, `--ink-muted: #9397a3` (contrast >= 4.5:1)
  - `--accent: #ff5b1f` (Signal Orange primary fills with `--on-accent: #070709`), `--accent-text: #ff7b47` (accessible text accent), `--accent-hover: #ff7542`
  - `--rule: rgba(244, 243, 238, 0.10)` and `--rule-strong: rgba(244, 243, 238, 0.20)`
- **Machined Hardware Surfaces (`@layer components`):**
  - `.machined-shell` + `.machined-core` (exposed via `MachinedCard` in `src/components/MotionPrimitives.tsx`) implement concentric Double-Bezel enclosures (`1.5rem` outer radius, `calc(1.5rem - 0.375rem)` inner radius with subtle top specular inset highlight).
- **Typography (`src/app/layout.tsx` via `next/font/google`):**
  - Display: `Space Grotesk` (`--font-display`)
  - Body: `Geist` (`--font-sans`)
  - Metadata & tabular indices: `Geist Mono` (`--font-mono`, `preload: false`, `tabular-nums`)
- **Reduced Motion (`prefers-reduced-motion: reduce`):**
  - Global CSS clamps animation/transition durations to `0.01ms`.
  - Motion components (`CustomCursor`, `HeroShowcase`, `BrowserFrame`, `ExpandableServicesList`, `MotionPrimitives`, `SmoothScroll`) respect `useReducedMotion()`.

---

## 2. Homepage & Component Architecture

1. **Floating Glass Island Navigation (`src/components/Navbar.tsx`):**
   - Centered floating pill (`max-w-6xl`, `rounded-full`, `backdrop-blur-xl`), single-line desktop nav links, button-in-button primary CTA, and accessible fullscreen mobile drawer with `inert` background locking, `Tab` focus trapping, and route-aware focus restoration (`restoreFocusRef`).
2. **Asymmetric Product-Led Hero (`src/components/HeroShowcase.tsx`):**
   - Above-the-fold 6/6 split pairing outcome-led positioning with an interactive 3-build live screenshot stage (`BrowserToolset.com`, `KhataLens`, `LocalFlow`).
3. **Outcomes & Reliability Bento (`src/components/AudienceOutcomesBento.tsx`):**
   - 3-cell Double-Bezel bento communicating small-business automation flows, founder MVP deliverables, and Junaid's 9+ years of Major Incident discipline (`ITIL 4 Foundation`).
4. **Selected Work Showcase (`src/components/WorkHorizontalGallery.tsx`, `BrowserFrame.tsx`, `WebGLWorkPlane.tsx`):**
   - Asymmetric featured split (`BrowserToolset.com`) + 2-column live product grid (`KhataLens`, `LocalFlow`) + compact archived v1 strip (`Flought page builder v1`).
   - `WebGLWorkPlane` lazily mounts the GLSL RGB-shift / radial ripple `<Canvas>` only on fine-pointer hover and unmounts cleanly on pointer leave.
   - `BrowserFrame` supports accessible `zoomable` lightboxes portaled to `document.body` with `inert`, `Tab` focus trapping, and exact `openerRef` focus restoration.
5. **Interactive Capabilities Explorer (`src/components/ExpandableServicesList.tsx`):**
   - Split selector + sticky Double-Bezel workflow simulation stage on desktop, collapsing to inline accordions below `lg:`.
6. **Process Strip & Live Intake Assistant (`src/components/ProcessStrip.tsx`, `src/components/LiveAssistantDemo.tsx`):**
   - 4-step engagement strip directly on `/` plus server-backed chat & lead intake card.

---

## 3. Backend Endpoints & Form Handling

Zero database is required. Only two server entry points exist:

### 3.1 `/api/assistant` (`src/app/api/assistant/route.ts`)
- **Chat mode (`mode: 'chat'`):** Rate-limited (`12` req / `10` min per hashed IP), validates `1..12` messages (`src/lib/assistant.ts`), normalizes Anthropic turns (`prepareAnthropicMessages`), and falls back cleanly (`OpenAI -> Anthropic -> site-index`).
- **Lead handoff mode (`mode: 'lead'`):** Validates `{ name, email, need, honeypot }` via `validateContactSubmission`, traps honeypot silently, enforces `5` req / `15` min rate limit, escapes HTML, and delivers email via Resend.

### 3.2 Contact Form Server Action (`src/app/contact/actions.ts`)
- `submitContactForm` validates `name`, `email`, `businessWebsite`, `service`, `budgetRange`, and `message`, preserves controlled client inputs on error, offers `"Send another inquiry"` reset on success, and delivers via Resend.

---

## 4. Security & Next.js Configuration (`next.config.ts`)

- Next.js `16.5.1` with `experimental.agentUpgrade: 'security'`.
- Baseline headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`), strict `Content-Security-Policy`, and `images.localPatterns` query protection.
