import type { Metadata } from 'next';
import {
  FAQ_COPY,
  SITE_CONFIG,
  type BuildItem,
  type FaqItem,
  type ServiceItem,
} from '@/content/site';
import { getSiteUrl } from '@/lib/siteUrl';

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const baseUrl = getSiteUrl();
  const canonical = input.path === '/' ? baseUrl : `${baseUrl}${input.path}`;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical },
    openGraph: {
      title: `${input.title} | ${SITE_CONFIG.brandName}`,
      description: input.description,
      url: canonical,
      siteName: SITE_CONFIG.brandName,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${input.title} | ${SITE_CONFIG.brandName}`,
      description: input.description,
    },
  };
}

export function buildProfessionalServiceJsonLd() {
  const url = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: SITE_CONFIG.brandName,
    url,
    email: SITE_CONFIG.email,
    description:
      'Independent studio building fast websites, practical AI automations, MVPs, team AI training, and IT incident management consulting for small businesses in the US, UK, EU, and Australia.',
    areaServed: ['United States', 'United Kingdom', 'European Union', 'Australia'],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
    },
    serviceType: [
      'AI automation and AI agents',
      'Web design and development',
      'MVP and web application development',
      'AI team training',
      'IT operations and incident management consulting',
    ],
  };
}

export function buildFaqJsonLdForItems(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildFaqPageJsonLd() {
  return buildFaqJsonLdForItems(FAQ_COPY.items);
}

export function buildServiceJsonLd(service: ServiceItem) {
  const baseUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.summary,
    url: `${baseUrl}/services/${service.slug}`,
    areaServed: ['United States', 'United Kingdom', 'European Union', 'Australia'],
    provider: {
      '@type': 'ProfessionalService',
      name: SITE_CONFIG.brandName,
      url: baseUrl,
      email: SITE_CONFIG.email,
    },
  };
}

export function buildProjectJsonLd(build: BuildItem) {
  const baseUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: build.name,
    description: build.oneLiner,
    url: `${baseUrl}/work/${build.slug}`,
    sameAs: build.href ?? undefined,
    creator: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: baseUrl,
    },
  };
}
