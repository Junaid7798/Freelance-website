export interface NavItem {
  label: string;
  href: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  problemsSolved: string[];
  examples: string[];
  whatsIncluded: string[];
  timeline: string;
}

export interface BuildItem {
  id: string;
  name: string;
  status: string;
  oneLiner: string;
  details: string;
  href: string | null;
  hrefLabel: string | null;
  image: string;
  imageAlt: string;
  tags: string[];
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

export interface AutomationStage {
  id: string;
  label: string;
  actor: string;
  detail: string;
  payload: string;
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
    role: 'Founder & Principal Builder',
    // TODO: Replace with real portrait image path (e.g. '/images/founder.jpg') in public/images/.
    photoPath: null as string | null,
    photoTodoNote: 'TODO: Add founder portrait photo (recommended 4:5 aspect ratio, 800x1000px)',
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
    eyebrow: 'India, working worldwide',
    headline: 'Websites and AI automations that give small businesses their time back.',
    subtext:
      'We build fast websites, practical AI workflows, and first-version web apps for service businesses across the US, UK, EU, and Australia.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
    secondaryCta: "See what we've built",
    secondaryHref: '/work',
  },
  automationFlow: {
    title: 'How a lead moves without manual admin',
    subtitle: 'An example inquiry-to-booking loop connected to your existing inbox, CRM, and calendar.',
    stages: [
      {
        id: 'lead',
        label: 'Lead arrives',
        actor: 'Website form or email',
        detail: 'A prospect submits a quote or service request after hours.',
        payload: 'HVAC install inquiry · Austin, TX',
      },
      {
        id: 'reply',
        label: 'AI drafts & replies',
        actor: 'Assistant + guardrails',
        detail: 'Reads context, answers common questions, and offers open call slots.',
        payload: 'Replied in plain English with next steps',
      },
      {
        id: 'crm',
        label: 'CRM updates',
        actor: 'Sheet or CRM sync',
        detail: 'Logs contact details, job type, and summary notes automatically.',
        payload: 'Record created + owner notified',
      },
      {
        id: 'booking',
        label: 'Booking confirmed',
        actor: 'Calendar + reminder',
        detail: 'Prospect picks a slot and receives confirmation without back-and-forth.',
        payload: '30-min intro call scheduled',
      },
    ] satisfies AutomationStage[],
  },
  audience: {
    headline: 'Built for owners who run the business, not an IT department.',
    description:
      'Clinics, law firms, HVAC and trades, real estate practices, coaches, local shops, and early-stage founders. You are busy, you do not want jargon, and you want more leads with less manual admin.',
    industries: [
      'Clinics & practices',
      'Law firms',
      'HVAC & trades',
      'Real estate',
      'Coaches & advisors',
      'Local shops',
      'Early-stage founders',
    ],
  },
  servicesSection: {
    headline: 'Five ways we help small teams move faster.',
    subtext: 'Focused software, clear scope, and systems your staff can actually use.',
    linkLabel: 'Explore all services',
  },
  workSection: {
    eyebrow: 'Recent builds',
    headline: "Things we've built and shipped.",
    subtext:
      'Real software products created by our founder. Client case studies will be added here as published engagements wrap up.',
    linkLabel: 'View full gallery',
  },
  processSection: {
    headline: 'Direct with the builder from day one.',
    subtext: 'No account managers, no surprise retainers, and no lock-in.',
    steps: [
      {
        number: '01',
        title: 'Free 30-minute call',
        description:
          'We listen to how your business runs today, spot the manual bottlenecks, and tell you plainly what is worth automating or rebuilding.',
      },
      {
        number: '02',
        title: 'Written plan in 48 hours',
        description:
          'You receive a clear scope, deliverable list, timeline, and fixed quote before any money changes hands.',
      },
      {
        number: '03',
        title: 'Short cycles with preview links',
        description:
          'We build in focused sprints and send a live preview link at every stage so you can click around and steer early.',
      },
      {
        number: '04',
        title: 'Launch, handover, and support',
        description:
          'We deploy to your own accounts, record a walkthrough for your team, and offer optional ongoing support when you want it.',
      },
    ] satisfies ProcessStep[],
    commitments: [
      {
        title: 'Direct work with the builder',
        description: 'You talk straight to the person designing and writing the system. Never handed off to junior account managers.',
      },
      {
        title: 'Clear scope before payment',
        description: 'Every project starts with a plain-English written plan so you know exactly what is being built and when it ships.',
      },
      {
        title: 'You own your code and accounts',
        description: 'Your domain, hosting, codebase, and automation workflows live in accounts you control.',
      },
    ],
  },
  faqSection: {
    headline: 'Straight answers before we talk.',
    items: [
      {
        question: 'Who does Flought work best for?',
        answer:
          'Small service businesses and early-stage founders in the US, UK, EU, and Australia. Typical clients include clinics, law firms, HVAC and trade businesses, real estate teams, coaches, and local shops who want less admin work and a website they are proud to share.',
      },
      {
        question: 'How do pricing and quotes work?',
        answer:
          'Every business has a different setup, so we do not publish cookie-cutter packages. After a free 30-minute discovery call, we send a written plan and quote within 48 hours with clear milestones before you commit.',
      },
      {
        question: 'Do we have to switch all our existing tools?',
        answer:
          'No. Most AI automations connect directly to the tools you already rely on, including Google Workspace, web forms, spreadsheets, email inboxes, calendars, and CRMs.',
      },
      {
        question: 'How do time zones work if you are based in India?',
        answer:
          'We overlap cleanly with UK, EU, and Australian business hours and schedule early-morning or evening windows for US East and West Coast calls. Between calls, you always have async updates and live preview links.',
      },
      {
        question: 'Do I own the website, code, and automations?',
        answer:
          'Yes. Everything is deployed into accounts under your name and ownership, with full repository access and documentation handed over at launch.',
      },
      {
        question: 'What happens after launch?',
        answer:
          'We walk your team through how everything works and hand over plain-language notes. If you want ongoing updates, monitoring, or new automations later, we can set up optional ongoing support.',
      },
    ] satisfies FaqItem[],
  },
  finalCta: {
    headline: 'Ready to get hours of admin back?',
    subtext: 'Tell us what is slowing your team down. We will reply with honest options or set up a free 30-minute call.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
  },
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'ai-automation',
    slug: 'ai-automation',
    title: 'AI automation and AI agents',
    shortTitle: 'AI Automation & Agents',
    summary:
      'Practical workflows and AI assistants that reply to leads fast, keep your CRM accurate, and take repetitive admin off your plate.',
    problemsSolved: [
      'Leads waiting hours or days for a first reply because nobody is watching the inbox.',
      'Staff copying information manually between forms, emails, spreadsheets, and invoices.',
      'Missed follow-ups and forgotten review requests after a job wraps up.',
    ],
    examples: [
      'Lead capture and instant tailored follow-up',
      'AI chat or booking assistant embedded on your website',
      'Inbox and email triage with draft replies',
      'Automatic quotes, invoices, and document data extraction',
      'CRM updates and post-job review requests',
      'Workflows connecting Google Workspace, forms, sheets, CRMs, and email',
    ],
    whatsIncluded: [
      'Workflow audit and tool-mapping session',
      'Custom automation build with fallback handling and error alerts',
      'Human-in-the-loop approval rules where accuracy matters',
      'Plain-language documentation and team walkthrough video',
    ],
    timeline: 'Typically 1 to 3 weeks from agreed scope to live workflow.',
  },
  {
    id: 'websites-redesigns',
    slug: 'websites-redesigns',
    title: 'Websites and redesigns',
    shortTitle: 'Websites & Redesigns',
    summary:
      'Fast, mobile-first websites with clear calls to action, built-in SEO basics, booking or quote forms, and clean analytics.',
    problemsSolved: [
      'Outdated, slow sites that make a strong local or specialist business look amateur.',
      'Visitors landing on mobile and leaving because there is no obvious way to book or ask for a quote.',
      'Sites locked inside bloated builders where small edits feel risky.',
    ],
    examples: [
      'Complete brand refresh and copy structure for service businesses',
      'High-speed Next.js marketing sites with interactive quote or booking flows',
      'Clean technical SEO foundations (metadata, schema markup, sitemaps, Core Web Vitals)',
      'Privacy-friendly analytics setup so you know which pages convert',
    ],
    whatsIncluded: [
      'Custom mobile-first design and responsive build',
      'On-page SEO structure, Open Graph tags, and sitemap setup',
      'Contact, quote, or booking integration with spam protection',
      'Deployment to your own domain and hosting account',
    ],
    timeline: 'Typically 2 to 4 weeks depending on page count and content readiness.',
  },
  {
    id: 'mvps-web-apps',
    slug: 'mvps-web-apps',
    title: 'MVPs and web apps',
    shortTitle: 'MVPs & Web Apps',
    summary:
      'Turning a founder idea into a working first version with a landing page, user accounts, dashboard, and payments so you can test with real users.',
    problemsSolved: [
      'Months spent planning a full product before a single real customer has tried it.',
      'Internal spreadsheets or manual processes that need a clean, reliable web tool.',
    ],
    examples: [
      'Customer portals and booking dashboards',
      'Niche SaaS first versions with authentication and subscription billing',
      'AI-assisted document or workflow utilities tailored to one industry',
    ],
    whatsIncluded: [
      'Tight scope definition focused on core user value',
      'Full-stack build (landing page, login, core app screens, database, payments)',
      'Staging preview link throughout the build',
      'Clean codebase handover so any engineer can extend it later',
    ],
    timeline: 'Typically 3 to 6 weeks for a focused first version.',
  },
  {
    id: 'ai-training',
    slug: 'ai-training',
    title: 'AI training and setup for teams',
    shortTitle: 'Team AI Training',
    summary:
      'Hands-on, practical sessions showing staff how to use AI tools safely and effectively inside their daily work.',
    problemsSolved: [
      'Teams either avoiding AI tools completely or pasting sensitive client details into public chats.',
      'Subscriptions going unused because nobody showed staff how AI applies to their real tasks.',
    ],
    examples: [
      'Department-specific workshops for ops, client support, legal/admin, or sales',
      'Safe data handling guidelines and privacy-first tool configuration',
      'Reusable prompt playbooks tailored to your actual emails, proposals, and SOPs',
    ],
    whatsIncluded: [
      'Pre-session intake to learn your team tools and daily tasks',
      'Live interactive training session with real work examples',
      'Written quick-reference playbook and safety checklist for staff',
      'Follow-up Q&A support after the session',
    ],
    timeline: 'Usually scheduled and delivered within 1 to 2 weeks.',
  },
  {
    id: 'it-incident-consulting',
    slug: 'it-incident-consulting',
    title: 'IT operations and incident management consulting',
    shortTitle: 'IT Ops & Incident Management',
    summary:
      'Built on 9+ years as a Major Incident Manager on enterprise accounts. Practical incident processes, escalation paths, and reviews for growing tech teams and MSPs.',
    problemsSolved: [
      'Outages turning into chaotic Slack threads with unclear ownership and slow updates.',
      'Customers losing trust because status communication lags behind technical triage.',
      'Same incidents repeating because post-incident reviews turn into blame or get skipped.',
    ],
    examples: [
      'Clear severity matrix and Major Incident escalation playbooks',
      'On-call handoffs and leadership/customer communication templates',
      'Blameless post-incident review templates and action-tracking cadence',
      'ITIL 4 aligned triage workflows tailored for lean SaaS teams and MSPs',
    ],
    whatsIncluded: [
      'Current-state review of alerts, escalation paths, and recent incidents',
      'Written incident playbook, severity definitions, and comms templates',
      'Tabletop walkthrough with engineering or support leads',
      'Optional advisory retainer as your team scales',
    ],
    timeline: 'Typically 2 to 4 weeks for process design and team rollout.',
  },
];

export const BUILDS: BuildItem[] = [
  {
    id: 'browsertoolset',
    name: 'BrowserToolset.com',
    status: 'Live product',
    oneLiner: '147+ free utilities that run fully in the browser, with no login and no uploads.',
    details:
      'Built for speed and privacy: every converter, formatter, PDF helper, and developer utility executes client-side so files never leave the user device.',
    href: 'https://browsertoolset.com',
    hrefLabel: 'Visit browsertoolset.com',
    image: '/images/work-browsertoolset.jpg',
    imageAlt: 'Dark precision optical glass prisms and matte anodized modules lit by cobalt rim light',
    tags: ['Web app', '147+ browser tools', 'Zero uploads'],
  },
  {
    id: 'khatalense',
    name: 'Khatalense.com',
    status: 'Live product',
    oneLiner: 'AI-powered invoice scanning and accounting reconciliation platform.',
    details:
      'Designed to turn messy invoice PDFs and document packs into structured, reviewable accounting entries without manual retyping.',
    href: 'https://khatalense.com',
    hrefLabel: 'Visit khatalense.com',
    image: '/images/work-khatalense.jpg',
    imageAlt: 'Architectural stack of dark and off-white paper sheets clamped by brushed metal on an obsidian desk',
    tags: ['AI extraction', 'Document workflow', 'SaaS'],
  },
  {
    id: 'localflow',
    name: 'LocalFlow',
    status: 'Shipped tool',
    oneLiner: 'A private, local speech-to-text tool built on Whisper.',
    details:
      'Runs transcription locally on the user machine for fast dictation and notes without sending voice audio to third-party cloud APIs.',
    href: null,
    hrefLabel: null,
    image: '/images/work-localflow.jpg',
    imageAlt: 'Machined titanium acoustic sculpture and perforated studio microphone grille on dark basalt',
    tags: ['Whisper AI', 'Local-first', 'Desktop utility'],
  },
  {
    id: 'flought-v1',
    name: 'Flought (v1)',
    status: 'Past product',
    oneLiner: 'A link-in-bio and personal page builder (SaaS) for creators and small businesses.',
    details:
      'Built end-to-end with multi-layout templates, visual customization, custom domains, and analytics before pivoting Flought into an independent studio.',
    href: null,
    hrefLabel: null,
    image: '/images/work-flought-v1.jpg',
    imageAlt: 'Layered smoked-glass plates and brushed aluminum slabs suspended over dark studio backdrop',
    tags: ['Past SaaS product', 'Next.js', 'Page builder'],
    isPastProduct: true,
  },
];

export const ABOUT_COPY = {
  headline: 'Calm under pressure. Obsessed with things actually working.',
  intro:
    'Flought is an independent software and AI automation studio based in India, working worldwide with small businesses across the US, UK, EU, and Australia.',
  storyParagraphs: [
    'Before starting Flought as a studio, I spent 9+ years as a Major Incident Manager leading high-severity outages across enterprise systems at large IT firms (ITIL 4 Foundation certified). When mission-critical systems break at 2 a.m., vague dashboards and buzzwords do not help. Clear communication, calm triage, and fixing the root cause do.',
    'In 2026, I started building and shipping AI products directly, from local speech-to-text tools to browser utilities and document automation platforms. Along the way, small service business owners kept asking for the same practical help: a site that represents their business properly and simple automations that stop leads and admin from slipping through the cracks.',
    'That is why Flought exists today. You work directly with the person building your website or workflow, get a clear written plan before spending a dollar, and keep full ownership of everything we build.',
  ],
  highlights: [
    { label: 'Enterprise background', value: '9+ years Major Incident Management' },
    { label: 'Certification', value: 'ITIL 4 Foundation' },
    { label: 'AI product shift', value: 'Shipping AI products since 2026' },
    { label: 'Operating model', value: 'India, working worldwide' },
  ],
};

export const CONTACT_COPY = {
  headline: 'Tell us what is taking too much time.',
  subtext:
    'Share a few lines about your business and what you need built or automated. You will hear back directly from the builder, usually within one business day.',
  budgetOptions: [
    { value: '', label: "Optional: Select a budget range (or leave blank)" },
    { value: 'unsure', label: "Not sure yet, let's scope it together" },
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
  jurisdiction: 'India, serving clients worldwide',
};
