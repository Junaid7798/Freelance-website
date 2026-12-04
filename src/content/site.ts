export interface NavItem {
  label: string;
  href: string;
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

export interface ServiceExampleBuild {
  title: string;
  summary: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  numeral: string;
  title: string;
  shortTitle: string;
  summary: string;
  concreteExample: string;
  whoItsFor: string[];
  problemsSolved: string[];
  examples: string[];
  exampleBuilds: ServiceExampleBuild[];
  whatsIncluded: string[];
  howItWorks: ProcessStep[];
  faqs: FaqItem[];
  timeline: string;
}

export interface BuildGalleryItem {
  src: string;
  alt: string;
  caption: string;
}

export interface BuildItem {
  id: string;
  slug: string;
  name: string;
  yearNote: string;
  domainLabel: string;
  oneLiner: string;
  annotation: string;
  details: string;
  problem: string;
  whatIBuilt: string;
  keyFeatures: string[];
  stack: string[];
  href: string | null;
  hrefLabel: string | null;
  image: string;
  imageAlt: string;
  gallery: BuildGalleryItem[];
  featured?: boolean;
  isPastProduct?: boolean;
}

export interface PrincipleItem {
  number: string;
  title: string;
  copy: string;
}

export const SITE_CONFIG = {
  brandName: 'Flought',
  domain: 'https://flought.com',
  email: 'hello@flought.com',
  location: 'India, working worldwide',
  regionsServed: ['US', 'UK', 'EU', 'Australia'],
  bookingUrl: '',
  founder: {
    name: '',
    role: 'Independent builder & former Major Incident Manager',
    photoPath: '',
  },
  primaryCtaLabel: 'Book a free call',
  primaryCtaHref: '/contact',
} as const;

export const NAV_ITEMS: NavItem[] = [
  { label: 'Work', href: '/work' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Process', href: '/process' },
  { label: 'Contact', href: '/contact' },
];

export const HOME_COPY = {
  hero: {
    headlinePrefix: 'I turn chaos into ',
    headlineAccent: 'systems',
    headlineSuffix: ' that run themselves.',
    subtext:
      'Nine years leading 3 a.m. enterprise incident response. Now I build fast websites, AI automations, and MVPs for small businesses.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
    secondaryCta: "See what I've built",
    secondaryHref: '/work',
  },
  storyChapters: [
    {
      id: 'chaos',
      title: 'The noise',
      copy: 'Missed inquiries, overflowing inboxes, and manual copy-paste across disconnected tools.',
    },
    {
      id: 'incident',
      title: 'The 3 a.m. discipline',
      copy: 'Nine years as a Major Incident Manager taught me to cut panic, isolate root causes, and keep critical systems calm.',
    },
    {
      id: 'systems',
      title: 'Systems that run themselves',
      copy: 'Fast websites and quiet AI workflows that answer leads, book calendars, and stay under your ownership.',
    },
  ],
  workSection: {
    headline: 'Selected work',
    intro: 'Real software I designed, coded, and shipped myself.',
    linkLabel: 'View all builds',
  },
  servicesSection: {
    headline: 'Capabilities',
    subtext: 'Five focused disciplines. Hover to preview, click to inspect what is included.',
    linkLabel: 'Explore all services',
  },
  finalCta: {
    headline: 'Ready to bring order to the busywork?',
    subtext:
      'Send a short note about your business. You will hear back directly from me within one business day.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
  },
};

export const PROCESS_COPY = {
  headline: 'How I work',
  intro:
    'You work straight with the builder from our first call to handover. No account managers, no lock-in, and fixed quotes before payment.',
  facts: [
    'Direct with the builder, never an account manager',
    'Clear written plan and fixed quote within 48 hours',
    'Live preview link shared at every stage of the build',
    'Code, domain, and cloud accounts stay 100% yours',
  ],
  steps: [
    {
      number: '01',
      title: 'A free 30-minute call',
      description:
        'You walk me through how inquiries, bookings, or admin work run today. I tell you plainly what is worth automating or rebuilding and what can wait.',
    },
    {
      number: '02',
      title: 'Written plan and quote within 48 hours',
      description:
        'I send a concise scope listing deliverables, milestones, timeline, and a fixed price before any money changes hands.',
    },
    {
      number: '03',
      title: 'A preview link at every stage',
      description:
        'I build in short cycles and send a live URL you can click through on your phone or laptop as each piece comes together.',
    },
    {
      number: '04',
      title: 'Handover, and you own everything',
      description:
        'We launch inside your own accounts and domain. I record a walkthrough for your staff, and optional ongoing support is available if needed.',
    },
  ] satisfies ProcessStep[],
};

export const FAQ_COPY = {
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
    whoItsFor: [
      'Service businesses losing warm inquiries while staff are out on jobs or with clients',
      'Small teams copying data by hand between forms, email inboxes, PDFs, and spreadsheets',
      'Owners who want instant follow-ups and booking assistants without hiring extra admin staff',
    ],
    problemsSolved: [
      'New inquiries sitting unanswered for hours while you or your staff are with clients.',
      'Copying names, phone numbers, and notes by hand between email, forms, invoices, and sheets.',
      'Missed follow-ups on sent quotes and forgotten customer review requests.',
    ],
    examples: [
      'Lead capture and instant tailored follow-up',
      'AI chat or booking assistant on your website',
      'Inbox triage, automatic quotes, invoices, and document extraction',
      'CRM updates and review requests across Google Workspace, forms, and email',
    ],
    exampleBuilds: [
      {
        title: 'Clinic inquiry & booking responder',
        summary:
          'Answers incoming web leads within 60 seconds, qualifies appointment type, logs notes to Google Sheets or CRM, and shares your calendar link.',
      },
      {
        title: 'Invoice & quote PDF extractor',
        summary:
          'Watches an accounts inbox for supplier PDFs, extracts line totals and due dates cleanly, flags low-confidence fields, and queues accounting drafts.',
      },
      {
        title: 'Post-job CRM & review trigger',
        summary:
          'Updates customer records when a job is marked complete in your calendar or sheet and schedules a polite follow-up note.',
      },
    ],
    whatsIncluded: [
      'Audit of your current inbox, form, sheet, and CRM flow',
      'Custom automation build with error alerts and fallback handling',
      'Human-approval checkpoints wherever accuracy matters',
      'Plain-language documentation and a recorded team walkthrough',
    ],
    howItWorks: [
      {
        number: '01',
        title: 'Trace the manual bottleneck',
        description: 'We map every inbox, form, sheet, and tool involved in the task today.',
      },
      {
        number: '02',
        title: 'Build with safe guardrails',
        description: 'Automated drafts, validation checks, and failure alerts so quiet errors never go unnoticed.',
      },
      {
        number: '03',
        title: 'Shadow test on real examples',
        description: 'We verify output accuracy side-by-side with your team before turning on live sending.',
      },
      {
        number: '04',
        title: 'Handover in your workspace',
        description: 'Deployed into accounts you control, with clear runbooks and walkthrough notes.',
      },
    ],
    faqs: [
      {
        question: 'Will AI ever send wrong promises or invented prices to customers?',
        answer:
          'No. Sensitive actions run behind strict rules, grounded knowledge bases limited to your approved facts, and human-approval drafts wherever judgment is needed.',
      },
      {
        question: 'What tools can you connect?',
        answer:
          'Google Workspace, Gmail, Outlook, forms, spreadsheets, Notion, Stripe, Calendly, and most CRMs or web webhooks.',
      },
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
    whoItsFor: [
      'Local and regional businesses whose current website feels slow, dated, or hard to use on mobile',
      'Clinics, trades, law offices, and consultants that rely on qualified inbound calls and quote forms',
      'Owners tired of bloated page builders that break on updates and hide clear calls to action',
    ],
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
    exampleBuilds: [
      {
        title: 'Trade & HVAC quote funnel',
        summary:
          'Mobile-first service site with service-area pages, fast 3-field quote intake, and instant confirmation routed to dispatch.',
      },
      {
        title: 'Clinic or private practice site',
        summary:
          'Calm, accessible layout answering patient preparation questions upfront and routing directly into online booking.',
      },
      {
        title: 'Independent consultancy flagship',
        summary:
          'Editorial service positioning paired with case notes, structured search metadata, and fast lead capture.',
      },
    ],
    whatsIncluded: [
      'Custom Next.js build tailored to your business',
      'Mobile and desktop testing across real screen sizes',
      'Technical SEO basics, sitemap, and contact spam protection',
      'Deployment under your own domain and hosting account',
    ],
    howItWorks: [
      {
        number: '01',
        title: 'Messaging & structure audit',
        description: 'We tighten what your ideal customer needs to read in the first five seconds.',
      },
      {
        number: '02',
        title: 'Custom design & copy layout',
        description: 'Live clickable staging URL built cleanly for phone and desktop viewports.',
      },
      {
        number: '03',
        title: 'Forms, speed & SEO checks',
        description: 'Structured metadata, Open Graph cards, Core Web Vitals tuning, and email testing.',
      },
      {
        number: '04',
        title: 'Launch on your domain',
        description: 'Clean handover of repository, domain DNS, and analytics.',
      },
    ],
    faqs: [
      {
        question: 'Can you help clarify our copy if our old site is messy?',
        answer:
          'Yes. Every site build starts by structuring headlines, services, and calls to action so visitors understand what you do without fluff.',
      },
      {
        question: 'Am I locked into monthly platform fees?',
        answer:
          'No. The site runs on standard modern hosting in your own account with zero proprietary page-builder lock-in.',
      },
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
    whoItsFor: [
      'Early-stage founders ready to ship a real product rather than click-through slides',
      'Service owners productizing an internal workflow into a paid client portal or tool',
      'Teams replacing brittle multi-tab spreadsheets with a dependable browser app',
    ],
    problemsSolved: [
      'Months spent planning without putting anything working in front of real users.',
      'Core customer workflows trapped inside fragile spreadsheets and manual emails.',
    ],
    examples: [
      'Client portals and self-serve booking dashboards',
      'Focused SaaS first versions with login and subscription billing',
      'Document processing or vertical AI web utilities',
    ],
    exampleBuilds: [
      {
        title: 'Vertical document reconciliation app',
        summary:
          'Web app where accountants upload multi-page PDF bills, inspect extracted line items, match ledger exports, and download clean files.',
      },
      {
        title: 'Client self-serve workspace portal',
        summary:
          'Authenticated dashboard for client onboarding forms, file sharing, status updates, and subscription billing.',
      },
      {
        title: 'Browser-first utility suite',
        summary:
          'Privacy-focused web tools executing complex tasks directly in the browser without requiring user uploads or accounts.',
      },
    ],
    whatsIncluded: [
      'Tight scope focused strictly on testing core user value',
      'Full-stack build: landing page, auth, database, payments, core screens',
      'Live staging link updated throughout the build',
      'Clean repository handed over under your ownership',
    ],
    howItWorks: [
      {
        number: '01',
        title: 'Cut scope to core value',
        description: 'We separate version-one essentials from nice-to-haves so you launch weeks sooner.',
      },
      {
        number: '02',
        title: 'Architecture & data schema',
        description: 'Clean auth, permissions, billing webhooks, and reliable backend validation.',
      },
      {
        number: '03',
        title: 'Weekly working builds',
        description: 'Every milestone ships to staging so you click through real flows as they grow.',
      },
      {
        number: '04',
        title: 'Production rollout & docs',
        description: 'Launched inside your cloud and Stripe accounts with full source code ownership.',
      },
    ],
    faqs: [
      {
        question: 'What stack do you build web apps on?',
        answer:
          'Typically Next.js, TypeScript, Tailwind CSS, Postgres, and Stripe, chosen for speed, maintainability, and zero vendor traps.',
      },
      {
        question: 'Can I hand the codebase to an in-house developer later?',
        answer:
          'Yes. Everything uses standard documented architecture in your own Git repository with clean type safety and setup scripts.',
      },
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
    whoItsFor: [
      'Small business teams paying for AI seats nobody really knows how to use well',
      'Clinics, legal practices, and agencies worried about staff pasting private data into public tools',
      'Managers who want repeatable daily templates rather than generic prompt hype',
    ],
    problemsSolved: [
      'Staff pasting confidential client records into public chat windows without privacy settings.',
      'AI licenses sitting unused because generic tutorials do not fit daily admin work.',
    ],
    examples: [
      'Role-specific live workshops for admin, support, or ops staff',
      'Privacy and safe-data-handling workspace setup',
      'Reusable prompt playbooks built from your real emails and SOPs',
    ],
    exampleBuilds: [
      {
        title: 'Legal & ops safe-AI setup',
        summary:
          'Zero-training data workspace configuration plus verified workflows for summarizing intake packets and drafting clean client updates.',
      },
      {
        title: 'Support & inbox reply library',
        summary:
          'Shared prompt templates tuned to your tone of voice so staff answer tricky questions consistently in minutes.',
      },
      {
        title: 'Leadership AI readiness briefing',
        summary:
          'Plain-language workshop separating useful time-saving tools from risky black-box tools.',
      },
    ],
    whatsIncluded: [
      'Pre-session review of your team tools and daily tasks',
      'Live interactive session using anonymized real examples',
      'Written quick-reference handbook and safety checklist',
      'Follow-up Q&A support after the session',
    ],
    howItWorks: [
      {
        number: '01',
        title: 'Review your real workflows',
        description: 'You share anonymized sample documents, emails, and recurring admin work ahead of time.',
      },
      {
        number: '02',
        title: 'Lock down workspace privacy',
        description: 'We configure team accounts so client information is excluded from public training.',
      },
      {
        number: '03',
        title: 'Run the live team workshop',
        description: 'Hands-on session tailored to non-technical staff using plain language.',
      },
      {
        number: '04',
        title: 'Deliver the team playbook',
        description: 'Staff keep a short handbook of tested templates and clear data-handling rules.',
      },
    ],
    faqs: [
      {
        question: 'Does our team need any technical background?',
        answer:
          'Not at all. Sessions are written for office managers, support coordinators, consultants, and founders.',
      },
      {
        question: 'Do we get a recording and handbook afterward?',
        answer:
          'Yes, every team receives both the session recording and a tailored quick-reference guide.',
      },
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
    whoItsFor: [
      'Growing SaaS teams and MSPs handling more frequent customer-facing outages without clear runbooks',
      'Technical founders tired of chaotic incident chat threads where nobody knows who leads comms',
      'Support and operations leads looking to standardize ITIL 4 aligned escalation cleanly',
    ],
    problemsSolved: [
      'Production outages turning into noisy chat threads with unclear ownership.',
      'Customers hearing about downtime late or receiving confusing technical updates.',
      'The same failure repeating because post-incident actions never got tracked.',
    ],
    examples: [
      'Severity matrix and Major Incident escalation playbooks',
      'On-call handoff checklists and stakeholder communication templates',
      'Blameless post-incident review structure and action cadence',
      'ITIL 4 aligned triage workflows for tech teams and MSPs',
    ],
    exampleBuilds: [
      {
        title: 'P1 / P2 escalation playbook',
        summary:
          'Clear severity criteria, bridge lead roles, 15-minute update cadences, and ready-to-send customer status messages.',
      },
      {
        title: 'On-call handoff & alert cleanup',
        summary:
          'Triage checklist reducing alert fatigue and giving incoming shift leads an immediate status view.',
      },
      {
        title: 'Blameless review system',
        summary:
          'Lightweight post-incident template and action-item audit routine that prevents repeat failures.',
      },
    ],
    whatsIncluded: [
      'Review of recent outages, alerting channels, and escalation gaps',
      'Written incident playbook and status communication templates',
      'Tabletop walkthrough with engineering or support leads',
      'Optional advisory retainer as your team grows',
    ],
    howItWorks: [
      {
        number: '01',
        title: 'Audit recent incidents',
        description: 'We examine how alerts trigger, how calls escalate, and where time was lost.',
      },
      {
        number: '02',
        title: 'Write practical runbooks',
        description: 'Short severity definitions, command roles, and ready-to-send comms templates.',
      },
      {
        number: '03',
        title: 'Run a tabletop drill',
        description: 'Your team practices a simulated outage together so nothing feels theoretical.',
      },
      {
        number: '04',
        title: 'Tune review follow-through',
        description: 'Simple weekly tracking so corrective actions actually get shipped.',
      },
    ],
    faqs: [
      {
        question: 'Is this enterprise bureaucracy for a 10-person team?',
        answer:
          'No. The goal is lightweight clarity: everyone knows when an issue is P1, who leads the response, and what gets sent to customers.',
      },
      {
        question: 'Do you draw on real production experience?',
        answer:
          'Yes, over 9 years managing Major Incidents on live enterprise accounts plus ITIL 4 Foundation certification.',
      },
    ],
    timeline: 'Typically 2 to 4 weeks for playbook design and team rollout.',
  },
];

export const BUILDS: BuildItem[] = [
  {
    id: 'browsertoolset',
    slug: 'browsertoolset',
    name: 'BrowserToolset.com',
    yearNote: 'Featured live build',
    domainLabel: 'browsertoolset.com',
    oneLiner:
      '147+ free PDF, image, video, and developer tools that run fully inside the browser, with no login and files never leaving your device.',
    annotation: '147+ tools, no login, local browser execution',
    details:
      'Every compression, merge, conversion, and formatting task runs locally in browser memory so private documents never touch an external server.',
    problem:
      'People wanting to merge a PDF, compress an image, or convert audio usually hit ad-heavy upload sites that require accounts or send private files to remote servers.',
    whatIBuilt:
      'I designed and coded a fast catalog of 147+ specialized tools powered by client-side WebAssembly and Canvas pipelines, zero sign-up walls, and instant keyboard search.',
    keyFeatures: [
      '147+ utilities spanning PDF, image, video, audio, text, and developer workflows',
      'Zero file uploads: processing runs strictly inside local browser memory',
      'No account creation, watermarks, or daily paywall limits',
      'Fast category navigation and instant client-side search across tools',
    ],
    stack: ['Next.js', 'TypeScript', 'WebAssembly', 'Web Workers', 'Tailwind CSS'],
    href: 'https://browsertoolset.com',
    hrefLabel: 'Visit live',
    image: '/work/browsertoolset.png',
    imageAlt: 'Live screenshot of BrowserToolset.com showing local in-browser PDF, image, and developer tools',
    gallery: [
      {
        src: '/work/browsertoolset.png',
        alt: 'BrowserToolset.com landing hero and quick tool search',
        caption: 'Main entry view showing zero-login promise and fast utility discovery.',
      },
      {
        src: '/work/browsertoolset-tools.png',
        alt: 'BrowserToolset.com categorized tool grid in browser',
        caption: 'Categorized directory across PDF, image, media, and developer utilities.',
      },
    ],
    featured: true,
  },
  {
    id: 'khatalense',
    slug: 'khatalens',
    name: 'KhataLens',
    yearNote: 'Live SaaS product',
    domainLabel: 'khatalens.com',
    oneLiner:
      'Turns multi-page invoice PDFs, photos, and bank lines into structured, Tally-ready GST reconciliation for accounting desks.',
    annotation: 'Bill scan to GSTR-2B match & Tally export',
    details:
      'Extracts invoice fields with confidence flags, reconciles GSTR-2B and bank entries, and exports structured files ready for accounting import.',
    problem:
      'Accounting clerks spend hours manually typing vendor GST numbers, invoice dates, tax splits, and bank matches from scanned PDFs and phone photos.',
    whatIBuilt:
      'I built KhataLens end-to-end as an accounting workflow SaaS that parses mixed invoices, flags uncertain fields visually, reconciles against GSTR-2B and bank lines, and outputs Tally-compatible exports.',
    keyFeatures: [
      'Multi-page PDF and bill-photo extraction tuned for Indian GST invoices',
      'Visual confidence indicators highlighting fields needing a quick human check',
      'Automated GSTR-2B and bank statement matching to catch mismatches early',
      'Clean Tally-ready structured exports replacing repetitive manual voucher entry',
    ],
    stack: ['Next.js', 'TypeScript', 'Structured AI Extraction', 'Postgres', 'Tailwind CSS'],
    href: 'https://khatalens.com',
    hrefLabel: 'Visit live',
    image: '/work/khatalense.png',
    imageAlt: 'Live screenshot of KhataLens showing invoice scanning and GST reconciliation',
    gallery: [
      {
        src: '/work/khatalense.png',
        alt: 'KhataLens product overview showing invoice extraction',
        caption: 'Invoice scanning and structured GST reconciliation interface.',
      },
      {
        src: '/work/khatalens-workflow.png',
        alt: 'KhataLens reconciliation and export workflow section',
        caption: 'Workflow breakdown for GSTR-2B verification and Tally-ready output.',
      },
    ],
  },
  {
    id: 'localflow',
    slug: 'localflow',
    name: 'LocalFlow',
    yearNote: 'Shipped desktop app',
    domainLabel: 'github.com/Junaid7798/LocalFlow',
    oneLiner:
      'Offline Windows push-to-talk speech-to-text built on Whisper so spoken notes never leave the machine.',
    annotation: 'Local Whisper dictation, zero cloud audio',
    details:
      'Hold a global hotkey, speak naturally, and insert clean text right at your cursor using local whisper.cpp inference with deterministic cleanup.',
    problem:
      'Cloud dictation tools send private meetings, patient notes, and sensitive messages across third-party servers and charge recurring monthly fees.',
    whatIBuilt:
      'I built LocalFlow as a privacy-first Windows desktop utility pairing a low-latency global hotkey with local whisper.cpp transcription, custom dictionary replacements, and local transcript history.',
    keyFeatures: [
      '100% offline speech recognition powered locally by whisper.cpp',
      'Global push-to-talk hotkey that types directly into any active Windows app',
      'Custom dictionary rules and deterministic cleanup for recurring terms',
      'Zero telemetry and zero audio bytes transmitted over any network',
    ],
    stack: ['Electron / Node', 'whisper.cpp', 'Windows Global Hooks', 'TypeScript'],
    href: 'https://github.com/Junaid7798/LocalFlow',
    hrefLabel: 'View on GitHub',
    image: '/work/localflow.png',
    imageAlt: 'Screenshot of LocalFlow desktop application showing offline Whisper push-to-talk dashboard',
    gallery: [
      {
        src: '/work/localflow.png',
        alt: 'LocalFlow main desktop dictation dashboard',
        caption: 'Primary LocalFlow interface showing model status and push-to-talk setup.',
      },
      {
        src: '/work/localflow-dictionary.png',
        alt: 'LocalFlow custom dictionary rules panel',
        caption: 'Local dictionary rules for correcting domain vocabulary offline.',
      },
    ],
  },
  {
    id: 'flought-v1',
    slug: 'flought',
    name: 'Flought (page builder)',
    yearNote: 'Past product',
    domainLabel: 'archive/link-in-bio',
    oneLiner:
      'My earlier link-in-bio and personal page builder SaaS for creators and small businesses, archived before pivoting Flought into a studio.',
    annotation: 'Earlier SaaS product, preserved in git archive',
    details:
      'Engineered full-stack with live mobile preview, modular drag-and-reorder blocks, theme presets, lead capture, and custom domain routing.',
    problem:
      'Most personal page tools locked creators into rigid one-column link lists with cramped styling and slow mobile loading.',
    whatIBuilt:
      'Before focusing Flought on studio builds for small businesses, I designed and built this full page-builder SaaS with live studio controls, responsive bento layouts, and publish snapshots.',
    keyFeatures: [
      'Real-time mobile and desktop preview synced directly to editor state',
      'Curated theme engine with custom color, typography, and cover controls',
      'Lead capture blocks and private owner analytics',
      'Preserved cleanly in the archive/link-in-bio repository branch',
    ],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Supabase Auth & DB'],
    href: null,
    hrefLabel: null,
    image: '/work/flought-builder.webp',
    imageAlt: 'Screenshot of the earlier Flought page builder showing live mobile preview and editor controls',
    gallery: [
      {
        src: '/work/flought-builder.webp',
        alt: 'Flought v1 studio page builder editor and phone preview',
        caption: 'Studio editor pairing live mobile preview beside modular block controls.',
      },
      {
        src: '/work/flought-choose.webp',
        alt: 'Flought v1 visual layout and starter selection screen',
        caption: 'Template and layout chooser from the earlier Flought SaaS build.',
      },
    ],
    isPastProduct: true,
  },
];

export const ABOUT_COPY = {
  headline: 'Calm when systems break. Particular about how they work.',
  intro:
    'Flought is a one-person software and AI automation studio based in India, working worldwide with small businesses across the US, UK, EU, and Australia.',
  storyParagraphs: [
    'For 9+ years, my job on enterprise accounts was leading Major Incidents at 3 a.m. (ITIL 4 Foundation certified). When live infrastructure went down, buzzwords did not help. You stayed calm, communicated clearly, found the real root cause, and made sure it stayed fixed.',
    'In 2026, I moved full-time into shipping my own web and AI software, from 147+ local utilities on BrowserToolset.com to offline Whisper dictation in LocalFlow and invoice reconciliation in KhataLens.',
    'Small business owners kept asking for the same practical foundation: a fast website that represents their standards properly, and quiet automations that stop leads and admin from falling through the cracks.',
  ],
  howIWork: [
    'You work directly with me from our initial 30-minute call through handover. There are no account managers translating requests.',
    'Every project starts with a fixed written scope and price within 48 hours of our call, plus live staging previews as work progresses.',
    'Everything ships into domains, code repositories, and cloud accounts your business owns 100%.',
  ],
  principles: [
    {
      number: '01',
      title: 'Fix root causes, not symptoms',
      copy: 'Incident management teaches you never to tape over a broken process. I clean up the manual step before automating around it.',
    },
    {
      number: '02',
      title: 'Honest scope over inflated promises',
      copy: 'No invented metrics, fake social proof, or hidden lock-in. If a simpler workflow saves you money, I tell you upfront.',
    },
    {
      number: '03',
      title: 'Guardrails around AI',
      copy: 'Automation should draft, route, and validate reliably with human checkpoints wherever accuracy matters.',
    },
    {
      number: '04',
      title: 'Complete client ownership',
      copy: 'You keep the domain, code repository, automations, and clear plain-English documentation at launch.',
    },
  ] satisfies PrincipleItem[],
  highlights: [
    { label: 'Background', value: '9+ years Major Incident Management' },
    { label: 'Certification', value: 'ITIL 4 Foundation' },
    { label: 'Own software', value: 'BrowserToolset, KhataLens, LocalFlow, Flought v1' },
    { label: 'Location', value: 'India, working worldwide' },
  ],
};

export const CONTACT_COPY = {
  headline: 'Tell me what needs sorting out.',
  subtext:
    'Share a short note about your business and what you want fixed or built. You will hear back directly from me within one business day.',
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
