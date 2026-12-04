# Flought (`flought.com`)

One-person studio site for Flought, built with Next.js (App Router), TypeScript, Tailwind CSS v4, Motion (`motion/react`), Phosphor Icons, and Vercel Analytics.

## Local development

```bash
npm install
npm run dev
```

Note: `src/styles/globals.css` is the source stylesheet; `src/app/globals.css` is compiled automatically by `scripts/styles.mjs` during `npm run dev` and `npm run build`.

## Verification commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## How to edit site copy

All marketing copy, navigation items, services, shipped product stories, process steps, FAQs, founder details, and legal metadata live in one file:

- [`src/content/site.ts`](src/content/site.ts)

Edit `HOME_COPY`, `SERVICES`, `ABOUT_COPY`, `CONTACT_COPY`, or `SITE_CONFIG` directly in `src/content/site.ts` and rebuild.

## How to add a case study or build

1. Capture a real screenshot (16:10 or 1440x900) of the live product and save it inside `public/work/` (for example `public/work/acme-build.png`).
2. Open `src/content/site.ts` and append a new `BuildItem` object to the `BUILDS` array:

```ts
{
  id: 'client-slug',
  name: 'Client or Product Name',
  yearNote: 'Client build',
  domainLabel: 'example.com',
  oneLiner: 'One honest sentence describing what problem it solves and what shipped.',
  annotation: 'Short margin note pointing at the key detail',
  details: 'Two sentences of plain context on the build.',
  href: 'https://example.com',
  hrefLabel: 'Visit example.com',
  image: '/work/acme-build.png',
  imageAlt: 'Live screenshot of Client Name website',
}
```

It automatically appears on `/work`.

## TODO checklist before production launch

1. **Founder name**: Replace `SITE_CONFIG.founder.name` (`[TODO: Founder name]`) and set `nameIsTodo: false` in `src/content/site.ts`.
2. **Founder portrait photo**: Save a 4:5 portrait photo inside `public/` (e.g. `public/founder.jpg`) and set `SITE_CONFIG.founder.photoPath = '/founder.jpg'` in `src/content/site.ts`.
3. **Booking call link**: Replace `SITE_CONFIG.bookingUrl` (`#TODO-booking-link`) with your real scheduling link and set `bookingUrlIsTodo: false` in `src/content/site.ts`.
4. **Resend API key**: Set `RESEND_API_KEY` and `RESEND_FROM` in Vercel project environment variables (and `.env.local` locally) so `/contact` and the live assistant deliver messages to `hello@flought.com`.
5. **LLM API key for live assistant**: Set `OPENAI_API_KEY` (or `ANTHROPIC_API_KEY`) in Vercel project environment variables for `/api/assistant` (without one, the assistant runs on grounded site-content responses).
6. **KhataLens URL check**: `khatalense.com` returned DNS NXDOMAIN during screenshot capture while `https://khatalens.com` loaded the live product, so the link currently points to `https://khatalens.com`, confirm this is the exact domain you want published.
