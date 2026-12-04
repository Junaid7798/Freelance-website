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
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export const HOME_COPY = {
  hero: {
    headline: 'When systems broke at 3 a.m., I was the person big companies called.',
    subtext:
      'For 9 years I led Major Incident Management on enterprise IT accounts. Now I build websites, practical AI automations, and first-version apps for small businesses in the US, UK, EU, and Australia, with the same obsession that things just work.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
    secondaryCta: "See what I've built",
    secondaryHref: '/work',
  },
  editorialNote: {
    statement:
      'I build for owners of clinics, law firms, HVAC and trade shops, real estate practices, coaches, local stores, and early-stage founders who want more qualified inquiries, fewer hours lost to inbox admin, and a website they are proud to hand out.',
    footnoteNumber: '1',
    marginNote:
      'You work directly with me from our first call to launch day. There are no account managers translating your requirements, and you keep every account and line of code.',
  },
  workSection: {
    headline: "What I've built",
    intro:
      'Real software I designed, wrote, and launched myself. Client builds will join this gallery as current engagements go public.',
    linkLabel: 'Open full archive',
  },
  servicesSection: {
    headline: 'What I can build for your business',
    subtext: 'Click any item to see the problems it solves, what goes into it, and how long it takes.',
    linkLabel: 'Read full service breakdown',
  },
  processSection: {
    headline: 'How I work',
    intro:
      'Every project starts with a direct conversation and a clear written plan. You never hand over money on vague promises.',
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
          'You walk me through how inquiries, bookings, or admin work run today. I tell you plainly what is worth automating or rebuilding and what you can leave alone.',
      },
      {
        number: '02',
        title: 'Written plan and quote within 48 hours',
        description:
          'I send a plain-English scope listing exact deliverables, milestones, timeline, and a fixed quote before any money changes hands.',
      },
      {
        number: '03',
        title: 'A preview link at every stage',
        description:
          'I work in short cycles and share a live link you can click through on your phone or laptop as each piece comes together.',
      },
      {
        number: '04',
        title: 'Handover, and you own everything',
        description:
          'We launch on your own hosting and domain, I record a walkthrough for your staff, and optional ongoing support is there if you ever want it.',
      },
    ] satisfies ProcessStep[],
  },
  faqSection: {
    headline: 'Questions owners usually ask first',
    items: [
      {
        question: 'Who is Flought a good fit for?',
        answer:
          'Small service businesses and early-stage founders in the US, UK, EU, and Australia. Most of my clients run clinics, law offices, HVAC and trade teams, real estate practices, coaching businesses, or local shops where leads and admin still rely on manual copy-paste.',
      },
      {
        question: 'Why are there no prices listed on the site?',
        answer:
          'A four-page clinic site, an inbox-to-CRM automation, and a custom MVP take very different amounts of work. After a free 30-minute call, I send a written plan and fixed quote within 48 hours so you are never guessing.',
      },
      {
        question: 'Do I have to replace Google Workspace or my current CRM?',
        answer:
          'No. Almost every automation I write connects straight to what your staff already open every morning: Google Workspace, web forms, spreadsheets, calendars, email inboxes, and common CRMs.',
      },
      {
        question: 'How do time zones work since you are in India?',
        answer:
          'My hours overlap directly with the UK, EU, and Australia, and I hold morning and evening call windows for US East and West Coast owners. Between calls, you always have a live preview link to inspect.',
      },
      {
        question: 'Do I own the website, automations, and code?',
        answer:
          'Yes, 100%. Everything runs inside accounts registered to your business, and you receive full repository access and plain-language notes on handover.',
      },
      {
        question: 'What happens once the build goes live?',
        answer:
          'I walk you and your team through how everything runs and leave clear written notes. If you want monthly maintenance, monitoring, or new workflows down the road, we can arrange optional ongoing support.',
      },
    ] satisfies FaqItem[],
  },
  finalCta: {
    headline: 'Tell me what is slowing your week down.',
    subtext:
      'Send a short note about your business or book a free 30-minute call. You will hear back directly from me, usually within one business day.',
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
      'Practical workflows connecting your forms, inbox, spreadsheets, and CRM so leads get answered fast and manual admin disappears.',
    concreteExample:
      'Example: A clinic website form that replies to a patient inquiry within a minute, answers basic prep questions, logs the inquiry in your sheet or CRM, and books an open slot on your calendar.',
    problemsSolved: [
      'New inquiries sitting unanswered for hours while you or your staff are out on jobs or with clients.',
      'Copying names, phone numbers, and job notes by hand between email, forms, invoices, and spreadsheets.',
      'Forgetting to follow up on sent quotes or ask happy customers for a Google review.',
    ],
    examples: [
      'Lead capture and instant tailored follow-up',
      'AI chat or booking assistant on your website',
      'Inbox triage, draft replies, and document data extraction',
      'Automatic quotes, invoices, CRM updates, and review requests',
    ],
    whatsIncluded: [
      'Audit of your current inbox, form, sheet, and CRM setup',
      'Custom workflow build with error alerts and fallback handling',
      'Human-approval checkpoints wherever accuracy matters',
      'Plain-English documentation and a recorded team walkthrough',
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
      'Fast, mobile-first websites with clear calls to action, contact and booking forms, built-in SEO basics, and clean analytics.',
    concreteExample:
      'Example: Replacing a slow template site for an HVAC contractor with a clean mobile page where homeowners can request a quote in 30 seconds and get an immediate confirmation.',
    problemsSolved: [
      'An outdated site that looks worse than the quality of service your business actually delivers.',
      'Phone visitors struggling to find what you do or how to book a call.',
      'Slow page loads and missing search fundamentals holding back local visibility.',
    ],
    examples: [
      'Full copy restructure and mobile-first design',
      'Quote request, contact, and calendar booking flows',
      'On-page SEO structure, schema markup, and Open Graph previews',
      'Privacy-friendly analytics setup',
    ],
    whatsIncluded: [
      'Custom Next.js build tailored to your business',
      'Mobile and desktop testing across real screen sizes',
      'Technical SEO essentials, sitemap, and contact spam protection',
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
      'Turning an early founder idea into a working first version with a landing page, user accounts, dashboard, and payments.',
    concreteExample:
      'Example: Taking a specialist consultant spreadsheet or niche B2B idea from notes to a working web app with login, Stripe checkout, and a clean dashboard in weeks rather than months.',
    problemsSolved: [
      'Spending months writing specs without putting anything real in front of paying users.',
      'Running core customer workflows out of brittle spreadsheets.',
    ],
    examples: [
      'Client portals and self-serve booking dashboards',
      'Focused SaaS first versions with login and subscription payments',
      'Document processing or vertical AI web utilities',
    ],
    whatsIncluded: [
      'Tight scope focused strictly on what tests the core idea',
      'Full-stack build: landing page, authentication, database, payments, core screens',
      'Live staging link updated throughout the build',
      'Clean, documented repository you own outright',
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
      'Hands-on sessions showing your staff how to use AI tools safely and reliably inside their actual daily work.',
    concreteExample:
      'Example: A two-hour workshop with a small law or ops office covering how to summarize long PDFs safely without leaking client details into public model training.',
    problemsSolved: [
      'Staff pasting confidential client records into public chat windows without guardrails.',
      'Paying for AI seats nobody opens because generic tutorials do not fit daily admin.',
    ],
    examples: [
      'Role-specific live sessions for admin, support, or ops staff',
      'Privacy and safe-data-handling rules tailored to your sector',
      'Shared prompt templates built from your own emails and SOPs',
    ],
    whatsIncluded: [
      'Pre-session review of your team tools and repetitive tasks',
      'Live interactive session using real anonymized examples',
      'Written quick-reference handbook and safety checklist',
      'Follow-up Q&A support after the workshop',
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
      'Built directly on my 9+ years leading Major Incidents at 3 a.m. for enterprise systems (ITIL 4 Foundation certified).',
    concreteExample:
      'Example: Setting up clear P1/P2 severity rules, on-call escalation paths, customer status templates, and blameless post-incident reviews for a growing MSP or SaaS engineering team.',
    problemsSolved: [
      'Production outages turning into noisy group chats where nobody knows who owns the call.',
      'Customers hearing about downtime late or receiving vague technical updates.',
      'The same failure repeating next month because post-incident actions never got tracked.',
    ],
    examples: [
      'Severity definitions and Major Incident escalation runbooks',
      'On-call handoff checklists and leadership/customer comms templates',
      'Blameless post-incident review format and follow-up cadence',
      'ITIL 4 aligned triage workflows sized for lean tech teams and MSPs',
    ],
    whatsIncluded: [
      'Review of recent outages, alerting channels, and escalation gaps',
      'Written incident playbook and communication templates',
      'Tabletop incident drill with your engineering or support leads',
      'Optional ongoing advisory check-ins as your team grows',
    ],
    timeline: 'Typically 2 to 4 weeks for playbook design and team rollout.',
  },
];

export const BUILDS: BuildItem[] = [
  {
    id: 'browsertoolset',
    name: 'BrowserToolset.com',
    yearNote: 'Live utility suite',
    domainLabel: 'browsertoolset.com',
    oneLiner:
      '147+ free PDF, image, video, and developer tools that run fully inside the browser, with no login and files never leaving your device.',
    annotation: '147+ tools, no login, files never leave your device',
    details:
      'Most online file converters force you to upload sensitive PDFs or pay after two clicks. I built BrowserToolset so every compression, merge, conversion, and formatting task executes locally on the user machine.',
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
      'Accounting teams spend month-end manually retyping line items and matching vendor bills against GSTR-2B filings. KhataLens extracts invoice fields with confidence flags and surfaces mismatches before filing.',
    href: 'https://khatalens.com',
    hrefLabel: 'Visit khatalens.com',
    image: '/work/khatalense.png',
    imageAlt: 'Live screenshot of KhataLens showing invoice scanning and GST reconciliation for accounting desks',
  },
  {
    id: 'localflow',
    name: 'LocalFlow',
    yearNote: 'Shipped desktop app',
    domainLabel: 'github.com/Junaid7798/LocalFlow',
    oneLiner:
      'Offline Windows push-to-talk speech-to-text built on whisper.cpp so spoken notes never touch a cloud server.',
    annotation: 'Runs Whisper locally on Windows, zero telemetry',
    details:
      'Built for people who dictate sensitive client notes or code comments and refuse to stream microphone audio to third-party servers. Hold a hotkey, speak, and get clean text straight at your cursor.',
    href: 'https://github.com/Junaid7798/LocalFlow',
    hrefLabel: 'View LocalFlow on GitHub',
    image: '/work/localflow.png',
    imageAlt: 'Screenshot of LocalFlow desktop application showing offline Whisper push-to-talk dashboard',
  },
  {
    id: 'flought-v1',
    name: 'Flought (v1 page builder)',
    yearNote: 'Past product',
    domainLabel: 'archive/link-in-bio',
    oneLiner:
      'My earlier link-in-bio and personal page builder (SaaS) for creators and small businesses, archived before refocusing Flought as a studio.',
    annotation: 'Earlier SaaS product, kept open in git archive',
    details:
      'Designed and built end-to-end with visual theme customization, drag-and-reorder blocks, custom domains, and analytics. Seeing small service owners struggle with websites and admin led me to pivot Flought into direct studio work.',
    href: null,
    hrefLabel: null,
    image: '/work/flought-builder.webp',
    imageAlt: 'Screenshot of the earlier Flought Studio page builder showing live mobile preview and editor controls',
    isPastProduct: true,
  },
];

export const ABOUT_COPY = {
  headline: 'Calm when things break. Particular about how they work.',
  intro:
    'Flought is a one-person software and AI automation studio based in India, working worldwide with small businesses across the US, UK, EU, and Australia.',
  storyParagraphs: [
    'For 9+ years, my job at large IT firms was leading Major Incidents across enterprise systems (ITIL 4 Foundation certified). When production infrastructure went down at 3 a.m., nobody cared about slide decks or hype. You stayed calm, kept stakeholders informed in plain English, found what actually broke, and made sure it stayed fixed.',
    'In 2026, I started shipping my own AI and web products full-time, from 147+ local browser utilities on BrowserToolset.com to offline Whisper dictation in LocalFlow and invoice reconciliation in KhataLens.',
    'Along the way, small service business owners kept asking me for practical help: a website that looks like a real company runs it, and automations that stop leads and invoices from slipping through the cracks. Now I work directly with owners one project at a time, with clear scope upfront and full ownership handed over at launch.',
  ],
  highlights: [
    { label: 'Background', value: '9+ years Major Incident Management' },
    { label: 'Certification', value: 'ITIL 4 Foundation' },
    { label: 'Products shipped', value: 'BrowserToolset, KhataLens, LocalFlow, Flought v1' },
    { label: 'Location', value: 'India, working worldwide' },
  ],
};

export const CONTACT_COPY = {
  headline: 'Tell me what is taking too much manual effort.',
  subtext:
    'Share a short note about your business and what you want to fix or build. You will hear back directly from me, usually within one business day.',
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
