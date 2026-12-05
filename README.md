# Flought (`flought.com`)

Studio portfolio and interactive showcase for **Flought**, a one-person software and AI automation studio based in India (`India, working worldwide`) serving small businesses and early-stage founders in the US, UK, EU, and Australia.

Core visual narrative: **"From chaos to signal"** - drawing on 9+ years leading 3 a.m. enterprise Major Incident response (ITIL 4 Foundation) to build fast websites, AI workflows, first-version web apps, team training, and incident playbooks.

---

## Stack & Key Packages

| Layer | Choice (`package.json`) | Notes |
| :--- | :--- | :--- |
| Framework | Next.js `16.4.3` (App Router, Turbopack) | Static + SSG routes (`generateStaticParams`) + server route/actions |
| Runtime | Node.js `>=24.0.0`, React `19.3.1`, TypeScript `5` | Async route `params`, strict TypeScript (`npm run typecheck`) |
| Styling | Tailwind CSS `^4` | Source CSS in `src/styles/globals.css`, compiled by `scripts/styles.mjs` |
| WebGL / 3D | `three` `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9` | Custom GLSL particle shaders and RGB-shift hover work planes |
| Scroll & Motion | `gsap` `^3.15.1` (`ScrollTrigger`), `lenis` `^1.3.30`, `motion` `^15.0.1` | Reduced-motion fallbacks across all animations and WebGL scenes |
| Icons & Analytics | `@phosphor-icons/react` `^2.1.10`, `@vercel/analytics` `^2.0.1` | Analytics mounted conditionally when `process.env.VERCEL === '1'` |

---

## Local Setup & Commands

### Prerequisites

- Node.js `24+` (`engines.node >= 24.0.0`)
- npm

### Development

```bash
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

Note on `--legacy-peer-deps`: `eslint` `^10` is installed alongside `eslint-config-next` `16.4.3`, so use `--legacy-peer-deps` when installing packages.

### CSS Compilation Workflow

Do **not** hand-edit `src/app/globals.css`.

- Edit CSS tokens and utilities in `src/styles/globals.css`.
- `npm run dev` (`predev`) and `npm run build` (`prebuild`) run `node scripts/styles.mjs` automatically, compiling `src/styles/globals.css` into `src/app/globals.css` using `@tailwindcss/node` and `@tailwindcss/oxide`.

### Verification Suite

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint (Next.js core-web-vitals + TypeScript + React 19 rules)
npm test            # Node test runner: tests/*.test.cjs (17 assertions)
npm run build       # Compiles styles, runs Next.js production build across all 24 targets
```

Note: Next.js `16.4.3` emits a security advisory check during builds; if the first `npm run build` exits with code `1` for that reminder, running `npx next build` completes the build cleanly. If routes are added or removed, stop the dev server and clear `.next/dev/types` before rebuilding.

---

## Routes & Pages

| Route | Source | Rendering | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Static (`○`) | 6-section homepage: Hero, 3-chapter WebGL Story, Selected Work horizontal snap-scroll, Capabilities accordion, Live Assistant demo, Final CTA + particle `FLOUGHT` wordmark |
| `/work` | `src/app/work/page.tsx` | Static (`○`) | Full index of shipped products linking to detail pages and live URLs |
| `/work/[slug]` | `src/app/work/[slug]/page.tsx` | SSG (`●`) | Project case notes (`browsertoolset`, `khatalens`, `localflow`, `flought`): problem, what was built, key features, stack, product views gallery, next-project navigation |
| `/services` | `src/app/services/page.tsx` | Static (`○`) | Overview of the 5 core studio services + `ProfessionalService` JSON-LD |
| `/services/[slug]` | `src/app/services/[slug]/page.tsx` | SSG (`●`) | Service detail page (`ai-automation`, `websites-redesigns`, `mvps-web-apps`, `ai-training`, `it-incident-consulting`): audience, problems solved, 3 example builds, deliverables, timeline, 4-step workflow, service FAQs + `Service` & `FAQPage` JSON-LD |
| `/about` | `src/app/about/page.tsx` | Static (`○`) | Founder story (9+ years Major Incident Management, ITIL 4 Foundation, building products since 2026), working model, operating principles |
| `/process` | `src/app/process/page.tsx` | Static (`○`) | 4-step client engagement workflow (30-min call, 48h written quote, live previews, full ownership handover) + general FAQ accordion + `FAQPage` JSON-LD |
| `/contact` | `src/app/contact/page.tsx` | Static (`○`) | Direct intake form (React `useActionState` -> Server Action `submitContactForm`) + direct email link + optional booking CTA |
| `/privacy` | `src/app/privacy/page.tsx` | Static (`○`) | Plain-English privacy policy (no postal address, zero ad pixels) |
| `/terms` | `src/app/terms/page.tsx` | Static (`○`) | Studio website and project scope terms |
| `/api/assistant` | `src/app/api/assistant/route.ts` | Dynamic (`ƒ`) | Grounded assistant chat endpoint + direct lead handoff to `hello@flought.com` |
| `/opengraph-image` | `src/app/opengraph-image.tsx` | Static (`○`) | Dynamic Open Graph preview image generator |
| `/sitemap.xml` | `src/app/sitemap.ts` | Static (`○`) | Full XML sitemap covering all static routes, `/work/[slug]`, and `/services/[slug]` |
| `/robots.txt` | `src/app/robots.ts` | Static (`○`) | Crawler rules referencing sitemap origin |

---

## Architecture Overview

Detailed technical notes (WebGL pipelines, shader uniforms, rate limits, accessibility tokens, and CSP rules) live in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```text
src/
├── app/                   # App Router pages, Server Actions, API routes, metadata & error boundaries
├── components/
│   ├── webgl/             # Three.js / GLSL canvases + procedural Float32Array morph buffers
│   ├── ChaosStorySection  # Sticky WebGL backdrop + Hero + 3-chapter pinned ScrollTrigger story
│   ├── WorkHorizontalGallery # Snap-scroll 1-project-per-screen carousel (arrow + tab + keyboard)
│   ├── ExpandableServicesList # Accordion with sticky interactive live simulations
│   ├── LiveAssistantDemo  # Grounded chat + lead intake widget backed by /api/assistant
│   ├── BrowserFrame       # Framed 16:10 screenshot wrapper with serif margin annotations
│   ├── Navbar / Footer    # Responsive header + fullscreen animated mobile overlay + studio footer
│   └── Preloader / CustomCursor / SmoothScroll / PageTransition / MotionPrimitives
├── content/site.ts        # Single source of truth for navigation, copy, builds, services, FAQs
├── lib/
│   ├── assistant.ts       # System prompt builder, payload validation, deterministic grounded fallback
│   ├── contact.ts         # Shared submission validator, URL normalizer, HTML escaper, sliding rate limiter
│   ├── seo.ts             # Metadata builders + ProfessionalService / Service / CreativeWork / FAQPage JSON-LD
│   └── siteUrl.ts         # Origin resolver (NEXT_PUBLIC_SITE_URL -> VERCEL_URL -> https://flought.com)
└── styles/globals.css     # Dark theme CSS tokens & Tailwind v4 entry
```

---

## Editing Content & Configuration

All copy, navigation, service breakdowns, case studies, FAQs, and studio identity live in `src/content/site.ts`.

### Optional Studio Fields (`SITE_CONFIG`)

- **`SITE_CONFIG.bookingUrl`**: Leave `''` to hide the external scheduling button on `/contact`. Set a live Cal.com / Calendly URL when ready to display `"Book a call"`.
- **`SITE_CONFIG.founder.name`** and **`SITE_CONFIG.founder.photoPath`**: Leave `''` to omit them cleanly from `/about` without rendering any placeholders. When set (e.g., portrait saved under `public/founder.jpg`), `/about` displays them automatically.

### Adding a New Case Study (`BUILDS`)

1. Save real `1440x900` (`16:10`) screenshots inside `public/work/` (hero screenshot plus secondary view screenshots for the detail gallery).
2. Append a `BuildItem` object to `BUILDS` in `src/content/site.ts` with:
   - `id`, `slug`, `name`, `yearNote`, `domainLabel`
   - `oneLiner`, `annotation`, `details`
   - `problem`, `whatIBuilt`, `keyFeatures[]`, `stack[]`
   - `href` (`string | null`), `hrefLabel` (`string | null`)
   - `image`, `imageAlt`, and `gallery[]` (`{ src, alt, caption }`)
3. Rebuild so `generateStaticParams` in `src/app/work/[slug]/page.tsx` and `src/app/sitemap.ts` generate the new static page and sitemap entry.

---

## Environment Variables

Configure these in `.env.local` for local testing and in Vercel Project Settings for deployments (see `.env.example`):

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Optional | `https://flought.com` | Canonical URL origin used in metadata, `robots.txt`, and `sitemap.xml` |
| `RESEND_API_KEY` | For live email | unset | Enables `submitContactForm` and assistant lead handoff to deliver emails via Resend |
| `RESEND_FROM` | When using Resend | `Flought <hello@flought.com>` | Verified sender identity in Resend |
| `CONTACT_TO_EMAIL` | Optional | `hello@flought.com` | Destination inbox for contact and assistant leads |
| `OPENAI_API_KEY` | Optional | unset | Enables OpenAI responses in `/api/assistant` (defaults to `gpt-4o-mini`) |
| `OPENAI_MODEL` | Optional | `gpt-4o-mini` | Override OpenAI chat model |
| `ANTHROPIC_API_KEY` | Optional | unset | Alternative LLM provider for `/api/assistant` if `OPENAI_API_KEY` is unset |
| `ANTHROPIC_MODEL` | Optional | `claude-3-5-haiku-latest` | Override Anthropic model |
| `RATE_LIMIT_SALT` | Optional | built-in fallback salt | Pepper used when hashing client IPs (`SHA-256`) for in-memory rate limiting |

Without `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`, `/api/assistant` responds deterministically using studio service, process, and portfolio facts (`provider: 'site-index'`). Without `RESEND_API_KEY`, form and lead submissions fail gracefully and prompt visitors to email `hello@flought.com` directly.

---

## Automated Tests (`tests/*.test.cjs`)

Tests run via Node's native test runner (`npm test`):

1. `tests/assistant.test.cjs`: validates grounded system prompt construction (no prices, no em-dashes), message validation (`1..12` messages, `<= 600` chars, last message from user), and deterministic fallback replies.
2. `tests/contact-validation.test.cjs`: tests valid form inputs, honeypot silent spam trapping, invalid email/short message rejection, safe URL normalization (`http:` / `https:` only), HTML entity escaping in email bodies, and sliding-window rate limiter enforcement + window expiry.
3. `tests/site-integrity.test.cjs`: enforces copy & asset invariants across `src/`:
   - Zero em-dashes (`\u2014`) or en-dashes (`\u2013`)
   - Zero banned agency/hype phrases or invented claims (`guaranteed roi`, `10x revenue`, `#1 agency`, etc.)
   - Zero uppercase tracked eyebrow labels (`uppercase tracking-[...]`)
   - Zero visible `TODO` markers anywhere in `src/`
   - All expected screenshots present in `public/work/` and legacy AI images / Supabase packages / legacy routes absent
   - Finite float coordinates across all 5 procedural WebGL particle buffers (`buildParticleBuffers`)

---

## Branches & Deployment

- `archive/link-in-bio`: preserves the original Next.js + Supabase link-in-bio application prior to the studio rebuild.
- Next.js configuration sets `images.formats: ['image/avif', 'image/webp']`, strict `localPatterns` (`pathname: '**'`, empty `search`), and full security headers + CSP in `next.config.ts`.
- Ready for Vercel deployment on Node `24+`.
