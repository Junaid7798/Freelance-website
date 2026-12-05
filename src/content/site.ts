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

export interface ServiceItem {
  id: string;
  numeral: string;
  title: string;
  summary: string;
  concreteExample: string;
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
  domainLabel: string;
  oneLiner: string;
  problem: string;
  whatIBuilt: string;
  keyFeatures: string[];
  stack: string[];
  href: string | null;
  hrefLabel: string | null;
  privateLabel?: string;
  image: string | null;
  imageAlt: string;
  gallery: BuildGalleryItem[];
  featured?: boolean;
  isPastProduct?: boolean;
}

export const SITE_CONFIG = {
  brandName: 'Flought',
  domain: 'https://flought.com',
  email: 'hello@flought.com',
  location: 'India, working worldwide',
  regionsServed: ['US', 'UK', 'EU', 'Australia'],
  bookingUrl: '',
  founder: {
    name: 'Junaid Khan',
    role: 'Independent builder and former Major Incident Manager',
    photoPath: '',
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
      'Nine years on the 3 a.m. incident call. Now I build websites, automations, and MVPs for small businesses.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
  },
  work: {
    headline: 'Selected work',
    intro: 'Four things I designed and shipped.',
  },
  services: {
    headline: 'What I do',
    intro: 'Five kinds of work. One person from call to handover.',
  },
  finalCta: {
    headline: 'Tell me what is stuck.',
    subtext: 'A short note is enough. I reply within one business day.',
    primaryCta: SITE_CONFIG.primaryCtaLabel,
  },
};

export const PROCESS_COPY = {
  headline: 'How a project runs',
  intro: 'You work with me directly. You own the result.',
  steps: [
    {
      number: '01',
      title: 'A free 30-minute call',
      description: 'You show me the mess. I say what is worth building.',
    },
    {
      number: '02',
      title: 'A written plan in 48 hours',
      description: 'Scope, timeline, and a fixed quote before any payment.',
    },
    {
      number: '03',
      title: 'A preview link at every stage',
      description: 'You click through the work on your own phone as it grows.',
    },
    {
      number: '04',
      title: 'You own the handover',
      description: 'Code, domain, and accounts stay in your name.',
    },
  ] satisfies ProcessStep[],
};

export const FAQ_COPY = {
  headline: 'Short answers',
  items: [
    {
      question: 'Who is this for?',
      answer:
        'Small businesses and early founders in the US, UK, EU, and Australia who want a site, an automation, or a first version of a product.',
    },
    {
      question: 'Why are there no prices?',
      answer: 'Scopes differ. After the call I send a written plan and a fixed quote within 48 hours.',
    },
    {
      question: 'Do I own the work?',
      answer: 'Yes. It ships into accounts, a domain, and a repository that you control.',
    },
    {
      question: 'How do time zones work?',
      answer:
        'I am in India and keep call slots that overlap the UK, EU, Australia, and US mornings and evenings.',
    },
  ] satisfies FaqItem[],
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'ai-automation',
    numeral: '01',
    title: 'AI automation and agents',
    summary: 'Forms, inbox, and CRM so a new lead gets a reply without a person copying it across.',
    concreteExample:
      'A website form that replies, logs the inquiry, and offers your booking link.',
    timeline: 'Scoped on the call, then a fixed quote within 48 hours.',
  },
  {
    id: 'websites',
    numeral: '02',
    title: 'Websites and redesigns',
    summary: 'A fast site with a clear next step, a working form, and the basics of search.',
    concreteExample: 'A service site where someone can request a quote from their phone in one pass.',
    timeline: 'Scoped on the call, then a fixed quote within 48 hours.',
  },
  {
    id: 'mvps',
    numeral: '03',
    title: 'MVPs and web apps',
    summary: 'A first version people can actually use: pages, login, and the one flow that matters.',
    concreteExample: 'A narrow product with accounts and a dashboard, instead of another slide deck.',
    timeline: 'Scoped on the call, then a fixed quote within 48 hours.',
  },
  {
    id: 'training',
    numeral: '04',
    title: 'AI training for teams',
    summary: 'A practical session on using AI in the work your staff already do, without leaking client data.',
    concreteExample: 'A live workshop with safe settings and a short playbook your team keeps.',
    timeline: 'Usually booked within a week or two of the call.',
  },
  {
    id: 'incidents',
    numeral: '05',
    title: 'IT operations and incident consulting',
    summary: 'Severity, escalation, and customer updates. Built on 9+ years as a Major Incident Manager, ITIL 4 Foundation.',
    concreteExample: 'A short playbook for who leads a P1, how often you update customers, and what gets reviewed after.',
    timeline: 'Scoped on the call, then a fixed quote within 48 hours.',
  },
];

export const BUILDS: BuildItem[] = [
  {
    id: 'browsertoolset',
    slug: 'browsertoolset',
    name: 'BrowserToolset.com',
    domainLabel: 'browsertoolset.com',
    oneLiner: '142 free tools that run in the browser. No login, and files never leave the device.',
    problem:
      'People merge a PDF or compress a photo on sites that demand an account or upload the file.',
    whatIBuilt:
      'I designed and coded BrowserToolset: 142 tools that run on the device with WebAssembly. Nothing is uploaded.',
    keyFeatures: [
      '142 tools for PDF, image, video, audio, and developer work',
      'No account, no watermark, no upload',
      'Files are processed in the browser and stay on the device',
    ],
    stack: ['WebAssembly', 'Browser'],
    href: 'https://browsertoolset.com',
    hrefLabel: 'Visit live',
    image: '/work/browsertoolset.png',
    imageAlt: 'BrowserToolset homepage: free in-browser tools, with a count of 142 and no upload',
    gallery: [
      {
        src: '/work/browsertoolset-tools.png',
        alt: 'BrowserToolset category list of PDF and image tools',
        caption: 'The tool directory on browsertoolset.com.',
      },
    ],
    featured: true,
  },
  {
    id: 'khatalens',
    slug: 'khatalens',
    name: 'KhataLens',
    domainLabel: 'khatalens.com',
    oneLiner: 'Invoice scan to GST reconciliation for Indian CA desks.',
    problem: 'A filing month arrives as phone photos, a GSTR-2B file, and a bank PDF in three different places.',
    whatIBuilt:
      'I built KhataLens to scan bills, match GSTR-2B and bank lines, and export to Tally or Zoho.',
    keyFeatures: [
      'Extracts bill data from PDFs and phone photos',
      'Matches invoices to GSTR-2B and bank lines',
      'Exports for Tally and Zoho',
      'Credits are spent only when the AI work runs',
    ],
    stack: ['Supabase'],
    href: 'https://khatalens.com',
    hrefLabel: 'Visit live',
    image: '/work/khatalens.png',
    imageAlt: 'KhataLens homepage: invoice scan to GST reconciliation for Indian CA desks',
    gallery: [
      {
        src: '/work/khatalens-workflow.png',
        alt: 'KhataLens page describing scan, GSTR-2B match, and bank reconciliation',
        caption: 'Scan, match GSTR-2B, then the bank.',
      },
    ],
  },
  {
    id: 'localflow',
    slug: 'localflow',
    name: 'LocalFlow',
    domainLabel: 'On device',
    oneLiner: 'Private speech-to-text, built on Whisper. It runs on the device.',
    problem: 'Cloud dictation sends private speech to someone else.',
    whatIBuilt: 'I built LocalFlow so recognition stays on the machine. There is no public site.',
    keyFeatures: [
      'Speech-to-text built on Whisper',
      'Runs on the device',
      'Shown in a demo, on request',
    ],
    stack: ['Whisper', 'On device'],
    href: null,
    hrefLabel: null,
    privateLabel: 'Private build, demo on request',
    image: null,
    imageAlt: '',
    gallery: [],
  },
  {
    id: 'flought-v1',
    slug: 'flought',
    name: 'Flought page builder',
    domainLabel: 'Past product',
    oneLiner: 'My earlier link-in-bio page builder, before this studio.',
    problem: 'Creators were stuck with a single column of links and very little control.',
    whatIBuilt:
      'I built a page builder with a live preview, reorderable blocks, and lead capture. It is a past product.',
    keyFeatures: [
      'Live preview beside the editor',
      'Themes, blocks, and lead capture',
      'No longer the product Flought sells',
    ],
    stack: ['Next.js', 'Supabase'],
    href: null,
    hrefLabel: null,
    image: '/work/flought-builder.webp',
    imageAlt: 'Earlier Flought page builder with a live mobile preview beside the editor',
    gallery: [
      {
        src: '/work/flought-choose.webp',
        alt: 'Earlier Flought page builder layout chooser',
        caption: 'Layout chooser from the earlier product.',
      },
    ],
    isPastProduct: true,
  },
];

export const ABOUT_COPY = {
  headline: 'I used to get the 3 a.m. call.',
  intro:
    'For 9+ years I led Major Incidents on enterprise accounts (ITIL 4 Foundation). The job was to stay calm, find the real fault, and leave the system fixed.',
  second:
    'Flought is that same discipline applied to small businesses: a site, an automation, or a first product. I am in India, working with owners in the US, UK, EU, and Australia.',
};

export const CONTACT_COPY = {
  headline: 'Tell me what needs sorting.',
  subtext: 'Name, email, and a few lines. I reply within one business day.',
  budgetOptions: [
    { value: '', label: 'Budget range (optional)' },
    { value: 'unsure', label: 'Not sure yet' },
    { value: 'under-2500', label: 'Under $2,500' },
    { value: '2500-5000', label: '$2,500 to $5,000' },
    { value: '5000-10000', label: '$5,000 to $10,000' },
    { value: '10000-plus', label: '$10,000+' },
  ],
  serviceOptions: [
    'AI automation and agents',
    'Website or redesign',
    'MVP or web app',
    'AI training for a team',
    'IT ops and incident consulting',
    'Not sure yet',
  ],
};

export const LEGAL_META = {
  effectiveDate: 'December 2026',
  contactEmail: SITE_CONFIG.email,
  jurisdiction: 'India, working worldwide',
};
