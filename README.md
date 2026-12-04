# Flought Studio (`flought.com`)

Independent studio website for Flought, built with Next.js (App Router), TypeScript, Tailwind CSS v4, Motion (`motion/react`), Phosphor Icons, and Vercel Analytics.

## Local development

```bash
npm install
npm run dev
```

Note: `src/styles/globals.css` is the source stylesheet; `src/app/globals.css` is generated automatically by `scripts/styles.mjs` during `npm run dev` and `npm run build`.

## Verification commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## How to edit site copy

All marketing copy, navigation links, services, FAQ items, founder details, and legal metadata live in one file:

- [`src/content/site.ts`](src/content/site.ts)

Edit `HOME_COPY`, `SERVICES`, `ABOUT_COPY`, `CONTACT_COPY`, or `SITE_CONFIG` directly in `src/content/site.ts` and rebuild.

## How to add a case study or build

1. Add a 16:9 image (recommended `1600x900` `.jpg` or `.webp`) inside `public/images/`.
2. Open `src/content/site.ts` and append a new `BuildItem` object to the `BUILDS` array:

```ts
{
  id: 'client-slug',
  name: 'Client or Product Name',
  status: 'Client build',
  oneLiner: 'One honest sentence describing what was built.',
  details: 'Short context on the problem solved and what shipped.',
  href: 'https://example.com', // or null if private
  hrefLabel: 'Visit example.com', // or null if href is null
  image: '/images/client-slug.jpg',
  imageAlt: 'Concise description of the visual',
  tags: ['Website', 'AI automation'],
}
```

It automatically appears on both `/work` and the Home page gallery.

## TODO checklist before production launch

1. **Founder name**: Update `SITE_CONFIG.founder.name` and set `nameIsTodo: false` in `src/content/site.ts`.
2. **Founder portrait photo**: Save the portrait photo to `public/images/founder.jpg` and set `SITE_CONFIG.founder.photoPath = '/images/founder.jpg'` in `src/content/site.ts`.
3. **Booking call link**: Replace `SITE_CONFIG.bookingUrl` (`#TODO-booking-link`) with your real scheduling URL and set `bookingUrlIsTodo: false` in `src/content/site.ts`.
4. **Resend API key**: Set `RESEND_API_KEY` and `RESEND_FROM` in Vercel project environment variables (and `.env.local` locally) so `/contact` sends inquiries to `hello@flought.com`.
5. **Khatalense.com one-liner (optional)**: Review the `khatalense` description in `src/content/site.ts` to make sure it reflects the exact copy you want published.
