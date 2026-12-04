export interface NavItem {
  label: string;
  href: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  numeral: string;
  title: string;
  shortTitle: string;
  summary: string;
  concreteExample: string;
  problemsSolved: string[];
  examples: string[];
  whatsIncluded: string[];
  timeline: string;
}

export interface BuildItem {
  id: string;
  name: string;
  yearNote: string;
  domainLabel: string;
  oneLiner: string;
  annotation: string;
  details: string;
  href: string | null;
  hrefLabel: string | null;
  image: string;
  imageAlt: string;
  featured?: boolean;
  isPastProduct?: boolean;
}

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const SITE_CONFIG = {
  brandName: 'Flought',
  domain: 'https://flought.com',
  email: 'hello@flought.com',
  location: 'India, working worldwide',
  regionsServed: ['US', 'UK', 'EU', 'Australia'],
  // TODO: Replace with your real Calendly / Cal.com booking URL when ready.
  bookingUrl: '#TODO-booking-link',
  bookingUrlIsTodo: true,
  founder: {
    // TODO: Replace with founder full name when ready to publish.
    name: '[TODO: Founder name]',
    nameIsTodo: true,
    role: 'Independent builder & former Major Incident Manager',
    // TODO: Replace with real portrait image path (e.g. '/founder.jpg') inside public/.
    photoPath: null as string | null,
    photoTodoNote: 'TODO: Add real founder portrait (4:5 ratio)',
  },
  primaryCtaLabel: 'Book a free call',
  primaryCtaHref: '/contact',
} as const;

export const NAV_ITEMS: NavItem[] = [
  { label: 'Work', href: '/work' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export const HOME_COPY = {
  hero: {
    headlinePrefix: 'I turn chaos into ',
    headlineAccent: 'systems',
    headlineSuffix: ' that run themselves.',
    subtext:
      'For 9 years I led Major Incidents at 3 a.m. for enterprise systems. Now I build fast websites, AI automations, and first-version web apps for small businesses in the US, UK, EU, and Australia.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
    secondaryCta: "See what I've built",
    secondaryHref: '/work',
  },
  storyChapters: [
    {
      id: 'chaos',
      title: 'The noise',
      copy: 'Missed inquiries, overflowing inboxes, and manual copy-paste between forms, sheets, and calendars.',
    },
    {
      id: 'incident',
      title: 'The 3 a.m. discipline',
      copy: 'Nine years as a Major Incident Manager taught me to strip away panic, isolate root causes, and keep critical systems calm.',
    },
    {
      id: 'automation',
      title: 'Flowing signal',
      copy: 'Inquiries get answered in under a minute, CRM entries update cleanly, and bookings land straight on your calendar.',
    },
    {
      id: 'websites',
      title: 'Built to convert',
      copy: 'Websites and first-version apps engineered for speed, clear calls to action, and complete ownership.',
    },
  ],
  workSection: {
    headline: 'Selected builds',
    intro:
      'Real software I designed, coded, and shipped myself. Client builds will join this gallery as current engagements go public.',
    linkLabel: 'Open full archive',
  },
  servicesSection: {
    headline: 'Capabilities',
    subtext: 'Five focused disciplines. Hover to preview, click to inspect what is included.',
    linkLabel: 'Full service breakdown',
  },
  processSection: {
    headline: 'How I work',
    intro:
      'You work straight with the builder from our first call to handover. No account managers, no lock-in.',
    facts: [
      'Direct with the builder, never an account manager',
      'Clear scope and fixed quote before payment',
      'Your code, domain, and accounts stay yours',
    ],
    steps: [
      {
        number: '01',
        title: 'A free 30-minute call',
        description:
          'You walk me through how inquiries, bookings, or admin work run today. I tell you plainly what is worth automating or rebuilding.',
      },
      {
        number: '02',
        title: 'Written plan and quote within 48 hours',
        description:
          'I send a clear scope listing deliverables, milestones, timeline, and a fixed quote before any money changes hands.',
      },
      {
        number: '03',
        title: 'A preview link at every stage',
        description:
          'I build in short cycles and share a live link you can click through on your phone or laptop as each piece comes together.',
      },
      {
        number: '04',
        title: 'Handover, and you own everything',
        description:
          'We launch on your own hosting and domain, I record a walkthrough for your team, and optional ongoing support is available.',
      },
    ] satisfies ProcessStep[],
  },
  faqSection: {
    headline: 'Questions owners ask first',
    items: [
      {
        question: 'Who is Flought a good fit for?',
        answer:
          'Small service businesses and early-stage founders in the US, UK, EU, and Australia. Typical clients run clinics, law offices, HVAC and trade businesses, real estate teams, coaching practices, or local shops.',
      },
      {
        question: 'Why are there no prices listed on the site?',
        answer:
          'A focused clinic website, an inbox-to-CRM automation, and a custom MVP take very different scopes of work. After a free 30-minute call, I send a written plan and fixed quote within 48 hours.',
      },
      {
        question: 'Do I have to replace Google Workspace or my current CRM?',
        answer:
          'No. Almost every automation I write connects straight to the tools your team already uses: Google Workspace, web forms, spreadsheets, calendars, email inboxes, and CRMs.',
      },
      {
        question: 'How do time zones work since you are in India?',
        answer:
          'My hours overlap cleanly with the UK, EU, and Australia, and I keep morning and evening call slots for US East and West Coast owners. Between calls, you always have a live preview link.',
      },
      {
        question: 'Do I own the website, automations, and code?',
        answer:
          'Yes, 100%. Everything deploys into accounts owned by your business, with full repository access and plain-language notes handed over at launch.',
      },
      {
        question: 'What happens once the build goes live?',
        answer:
          'I walk you and your staff through how everything works and leave written documentation. Optional ongoing support or a retainer is available whenever you want updates or new workflows.',
      },
    ] satisfies FaqItem[],
  },
  finalCta: {
    headline: 'Ready to bring order to the busywork?',
    subtext:
      'Send a short note about your business or book a free 30-minute call. You will hear back directly from me.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
  },
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'ai-automation',
    slug: 'ai-automation',
    numeral: '01',
    title: 'AI automation and AI agents',
    shortTitle: 'AI Automation & Agents',
    summary:
      'Workflows connecting your forms, inbox, spreadsheets, and CRM so leads get answered fast and manual admin disappears.',
    concreteExample:
      'A clinic website form that replies within a minute, answers basic prep questions, logs the inquiry in your sheet or CRM, and books the patient into your calendar.',
    problemsSolved: [
      'New inquiries sitting unanswered for hours while you or your staff are with clients.',
      'Copying names, phone numbers, and notes by hand between email, forms, invoices, and sheets.',
      'Missed follow-ups on sent quotes and forgotten review requests.',
    ],
    examples: [
      'Lead capture and instant tailored follow-up',
      'AI chat or booking assistant on your website',
      'Inbox triage, automatic quotes, invoices, and document extraction',
      'CRM updates and review requests across Google Workspace, forms, and email',
    ],
    whatsIncluded: [
      'Audit of your current inbox, form, sheet, and CRM flow',
      'Custom automation build with error alerts and fallback handling',
      'Human-approval checkpoints wherever accuracy matters',
      'Plain-language documentation and a recorded team walkthrough',
    ],
    timeline: 'Typically 1 to 3 weeks from agreed scope to live workflow.',
  },
  {
    id: 'websites-redesigns',
    slug: 'websites-redesigns',
    numeral: '02',
    title: 'Websites and redesigns',
    shortTitle: 'Websites & Redesigns',
    summary:
      'Fast, mobile-first websites with clear calls to action, contact and booking forms, built-in SEO basics, and analytics.',
    concreteExample:
      'Replacing a slow builder site for an HVAC contractor with a responsive page where homeowners request a quote in 30 seconds and get an instant confirmation.',
    problemsSolved: [
      'An outdated site that undersells the quality of service your business delivers.',
      'Mobile visitors leaving because there is no clear path to book or request a quote.',
      'Slow page loads and missing search structure holding back local visibility.',
    ],
    examples: [
      'Full design overhaul and clear copy structure',
      'Quote request, contact, and calendar booking flows',
      'On-page SEO essentials, schema markup, and Open Graph previews',
      'Privacy-friendly analytics setup',
    ],
    whatsIncluded: [
      'Custom Next.js build tailored to your business',
      'Mobile and desktop testing across real screen sizes',
      'Technical SEO basics, sitemap, and contact spam protection',
      'Deployment under your own domain and hosting account',
    ],
    timeline: 'Typically 2 to 4 weeks depending on page count and content readiness.',
  },
  {
    id: 'mvps-web-apps',
    slug: 'mvps-web-apps',
    numeral: '03',
    title: 'MVPs and web apps',
    shortTitle: 'MVPs & Web Apps',
    summary:
      'Turning an early founder idea into a working first version with a landing page, login, dashboard, and payments.',
    concreteExample:
      'Taking a specialist workflow from spreadsheets and notes into a working web app with user accounts, Stripe checkout, and a dashboard ready for real users.',
    problemsSolved: [
      'Months spent planning without putting anything working in front of real users.',
      'Core customer workflows trapped inside fragile spreadsheets.',
    ],
    examples: [
      'Client portals and self-serve booking dashboards',
      'Focused SaaS first versions with login and subscription billing',
      'Document processing or vertical AI web utilities',
    ],
    whatsIncluded: [
      'Tight scope focused strictly on testing core user value',
      'Full-stack build: landing page, auth, database, payments, core screens',
      'Live staging link updated throughout the build',
      'Clean repository handed over under your ownership',
    ],
    timeline: 'Typically 3 to 6 weeks for a focused first version.',
  },
  {
    id: 'ai-training',
    slug: 'ai-training',
    numeral: '04',
    title: 'AI training and setup for teams',
    shortTitle: 'Team AI Training',
    summary:
      'Practical sessions showing staff how to use AI tools safely and reliably inside their actual daily work.',
    concreteExample:
      'A live workshop with an operations or legal admin team on summarizing documents safely without leaking client data into public model training.',
    problemsSolved: [
      'Staff pasting confidential client records into public chat windows without rules.',
      'AI licenses sitting unused because generic tutorials do not fit daily work.',
    ],
    examples: [
      'Role-specific live workshops for admin, support, or ops staff',
      'Privacy and safe-data-handling configuration',
      'Reusable prompt playbooks built from your real emails and SOPs',
    ],
    whatsIncluded: [
      'Pre-session review of your team tools and daily tasks',
      'Live interactive session using anonymized real examples',
      'Written quick-reference handbook and safety checklist',
      'Follow-up Q&A support after the session',
    ],
    timeline: 'Usually scheduled and delivered within 1 to 2 weeks.',
  },
  {
    id: 'it-incident-consulting',
    slug: 'it-incident-consulting',
    numeral: '05',
    title: 'IT operations and incident management consulting',
    shortTitle: 'IT Ops & Incident Management',
    summary:
      'Built on 9+ years as a Major Incident Manager on enterprise accounts (ITIL 4 Foundation certified).',
    concreteExample:
      'Setting up P1/P2 severity definitions, on-call escalation paths, customer status templates, and blameless post-incident reviews for a growing MSP or SaaS team.',
    problemsSolved: [
      'Production outages turning into noisy chat threads with unclear ownership.',
      'Customers hearing about downtime late or receiving vague technical updates.',
      'The same failure repeating because post-incident actions never got tracked.',
    ],
    examples: [
      'Severity matrix and Major Incident escalation playbooks',
      'On-call handoff checklists and stakeholder communication templates',
      'Blameless post-incident review structure and action cadence',
      'ITIL 4 aligned triage workflows for tech teams and MSPs',
    ],
    whatsIncluded: [
      'Review of recent outages, alerting channels, and escalation gaps',
      'Written incident playbook and status communication templates',
      'Tabletop walkthrough with engineering or support leads',
      'Optional advisory retainer as your team grows',
    ],
    timeline: 'Typically 2 to 4 weeks for playbook design and team rollout.',
  },
];

export const BUILDS: BuildItem[] = [
  {
    id: 'browsertoolset',
    name: 'BrowserToolset.com',
    yearNote: 'Featured live build',
    domainLabel: 'browsertoolset.com',
    oneLiner:
      '147+ free PDF, image, video, and developer tools that run fully inside the browser, with no login and files never leaving your device.',
    annotation: '147+ tools, no login, files never leave your device',
    details:
      'Every compression, merge, conversion, and formatting task executes locally on the user device so private documents never touch a remote server.',
    href: 'https://browsertoolset.com',
    hrefLabel: 'Visit browsertoolset.com',
    image: '/work/browsertoolset.png',
    imageAlt: 'Live screenshot of BrowserToolset.com showing local in-browser PDF, image, and developer tools',
    featured: true,
  },
  {
    id: 'khatalense',
    name: 'KhataLens',
    yearNote: 'Live SaaS product',
    domainLabel: 'khatalens.com',
    oneLiner:
      'Turns multi-page invoice PDFs, photos, and bank lines into structured, Tally-ready GST reconciliation for Indian accounting desks.',
    annotation: 'Bill scan to GSTR-2B match & Tally export',
    details:
      'Extracts invoice fields with confidence flags, matches GSTR-2B and bank lines, and exports clean entries for accounting teams.',
    href: 'https://khatalens.com',
    hrefLabel: 'Visit khatalens.com',
    image: '/work/khatalense.png',
    imageAlt: 'Live screenshot of KhataLens showing invoice scanning and GST reconciliation',
  },
  {
    id: 'localflow',
    name: 'LocalFlow',
    yearNote: 'Shipped desktop app',
    domainLabel: 'github.com/Junaid7798/LocalFlow',
    oneLiner:
      'Offline Windows push-to-talk speech-to-text built on Whisper so spoken notes never leave the machine.',
    annotation: 'Local Whisper dictation, zero cloud audio',
    details:
      'Hold a hotkey, speak, and insert clean text at your cursor via whisper.cpp with deterministic offline cleanup and zero telemetry.',
    href: 'https://github.com/Junaid7798/LocalFlow',
    hrefLabel: 'View LocalFlow on GitHub',
    image: '/work/localflow.png',
    imageAlt: 'Screenshot of LocalFlow desktop application showing offline Whisper push-to-talk dashboard',
  },
  {
    id: 'flought-v1',
    name: 'Flought (page builder)',
    yearNote: 'Past product',
    domainLabel: 'archive/link-in-bio',
    oneLiner:
      'My earlier link-in-bio and personal page builder SaaS for creators and small businesses, archived before pivoting Flought into a studio.',
    annotation: 'Earlier SaaS product, preserved in archive branch',
    details:
      'Built end-to-end with visual theme customization, drag-and-reorder blocks, custom domains, and analytics.',
    href: null,
    hrefLabel: null,
    image: '/work/flought-builder.webp',
    imageAlt: 'Screenshot of the earlier Flought page builder showing live mobile preview and editor controls',
    isPastProduct: true,
  },
];

export const ABOUT_COPY = {
  headline: 'Calm when systems break. Particular about how they work.',
  intro:
    'Flought is a one-person software and AI automation studio based in India, working worldwide with small businesses across the US, UK, EU, and Australia.',
  storyParagraphs: [
    'For 9+ years, my job at large IT firms was leading Major Incidents across enterprise systems (ITIL 4 Foundation certified). When infrastructure went down at 3 a.m., slide decks and buzzwords did not matter. You stayed calm, kept people informed clearly, found what actually broke, and made sure it stayed fixed.',
    'In 2026, I started shipping my own AI and web products full-time, from 147+ local browser utilities on BrowserToolset.com to offline Whisper dictation in LocalFlow and invoice reconciliation in KhataLens.',
    'Along the way, small business owners kept asking for practical help: a website that represents them properly and automations that stop leads and invoices from getting lost. Now I work directly with owners one project at a time, with clear scope upfront and full ownership handed over at launch.',
  ],
  highlights: [
    { label: 'Background', value: '9+ years Major Incident Management' },
    { label: 'Certification', value: 'ITIL 4 Foundation' },
    { label: 'Products shipped', value: 'BrowserToolset, KhataLens, LocalFlow, Flought v1' },
    { label: 'Location', value: 'India, working worldwide' },
  ],
};

export const CONTACT_COPY = {
  headline: 'Tell me what needs sorting out.',
  subtext:
    'Share a short note about your business and what you want fixed or built. You will hear back directly from me, usually within one business day.',
  budgetOptions: [
    { value: '', label: 'Optional: Select a budget range (or leave blank)' },
    { value: 'unsure', label: 'Not sure yet, happy to scope it together' },
    { value: 'under-2500', label: 'Under $2,500' },
    { value: '2500-5000', label: '$2,500 - $5,000' },
    { value: '5000-10000', label: '$5,000 - $10,000' },
    { value: '10000-plus', label: '$10,000+' },
  ],
  serviceOptions: [
    'AI automation and AI agents',
    'Website or redesign',
    'MVP or custom web app',
    'AI training and setup for a team',
    'IT ops and incident management consulting',
    'Not sure yet',
  ],
};

export const LEGAL_META = {
  effectiveDate: 'December 2026',
  contactEmail: SITE_CONFIG.email,
  jurisdiction: 'India, working worldwide',
};
