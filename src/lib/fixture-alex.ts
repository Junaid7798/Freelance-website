import type { CreatorProfile } from './types';

export const alex: CreatorProfile = {
    id: 'profile-alex-bento',
    username: 'alexrivera',
    displayName: 'Alex Rivera',
    bio: 'Product Designer & Software Architect. Building the next generation of creative tools at the intersection of AI and human taste.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    archetypeId: 'bento',
    planStatus: 'pro',
    trialEndsAt: '2026-11-01T00:00:00Z',
    isVerified: true,
    socials: [
      { platform: 'twitter', url: 'https://x.com/alexrivera', handle: '@alexrivera' },
      { platform: 'github', url: 'https://github.com/alexrivera', handle: 'alexrivera' },
      { platform: 'youtube', url: 'https://youtube.com/@alexriveradesign', handle: 'Alex Rivera' },
      { platform: 'instagram', url: 'https://instagram.com/alexrivera', handle: 'alexrivera' }
    ],
    themeConfig: {
      accentColor: '#0ea5e9',
      glassmorphism: true,
      badgeEnabled: false
    },
    seoConfig: {
      metaTitle: 'Alex Rivera — Systems & Digital Architecture',
      metaDescription: 'Product Designer & Software Architect. Curated essays, open-source UI kits, and private advisory bookings.',
      ogImageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      appendUtmParams: true
    },
    blocks: [
      {
        id: 'block-1',
        type: 'bento_card',
        title: 'Latest System Design Essay',
        subtitle: 'Why edge compilation beats database queries for creator identity',
        destinationUrl: 'https://substack.com/@alexrivera',
        thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
        isActive: true,
        isSpotlight: true,
        sortOrder: 1,
        metadata: { colSpan: 2, badgeText: 'Featured' }
      },
      {
        id: 'block-2',
        type: 'bento_card',
        title: 'Open Source UI Kit',
        subtitle: '14.2k stars on GitHub',
        destinationUrl: 'https://github.com/alexrivera/modern-tokens',
        isActive: true,
        sortOrder: 2,
        metadata: { colSpan: 1, badgeText: '★ 14.2k' }
      },
      {
        id: 'block-3',
        type: 'bento_card',
        title: 'YouTube Breakdowns',
        subtitle: 'Deep dives on interface design',
        destinationUrl: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
        isActive: true,
        sortOrder: 3,
        metadata: { colSpan: 1, badgeText: 'Video' }
      },
      {
        id: 'block-header-1',
        type: 'header_text',
        title: 'Dispatch & Consultations',
        isActive: true,
        sortOrder: 4,
        metadata: { colSpan: 2 }
      },
      {
        id: 'block-4',
        type: 'lead_capture',
        title: 'Join the Weekly Dispatch',
        subtitle: 'Every Sunday: 1 curated design pattern, 1 architecture teardown.',
        destinationUrl: 'https://substack.com',
        isActive: true,
        sortOrder: 5,
        metadata: { colSpan: 2 }
      },
      {
        id: 'block-5',
        type: 'link',
        title: 'Schedule a 1:1 Architecture Review',
        subtitle: '30-minute founder consultation on Cal.com',
        destinationUrl: 'https://cal.com/alexrivera',
        isActive: true,
        scheduleStart: '2026-10-01T00:00:00Z',
        scheduleEnd: '2026-11-30T23:59:00Z',
        sortOrder: 6,
        metadata: { colSpan: 2 }
      }
    ]
  };
