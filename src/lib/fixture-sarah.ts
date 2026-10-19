import type { CreatorProfile } from './types';

export const sarah: CreatorProfile = {
    id: 'profile-sarah-editorial',
    username: 'sarahmode',
    displayName: 'SARAH VOGEL',
    bio: 'PARIS / MILAN. Creative director & visual storyteller. Represented by Elite Paris. SS27 capsule collection now streaming.',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    archetypeId: 'editorial',
    planStatus: 'pro',
    trialEndsAt: '2026-11-01T00:00:00Z',
    isVerified: true,
    socials: [
      { platform: 'instagram', url: 'https://instagram.com/sarahmode', handle: '@sarahmode' },
      { platform: 'twitter', url: 'https://x.com/sarahmode', handle: '@sarahmode' },
      { platform: 'tiktok', url: 'https://tiktok.com/@sarahmode', handle: '@sarahmode' },
      { platform: 'whatsapp', url: 'https://wa.me/33612345678', handle: 'Concierge' }
    ],
    themeConfig: {
      accentColor: '#d4af37',
      bgImageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
      badgeEnabled: false
    },
    blocks: [
      {
        id: 'block-e1',
        type: 'bento_card',
        title: 'Vogue Runway Interview',
        subtitle: 'The return of architectural tailoring in Milan',
        destinationUrl: 'https://vogue.com',
        thumbnailUrl: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=600&q=80',
        isActive: true,
        sortOrder: 1,
        metadata: { badgeText: 'Editorial Exclusive' }
      },
      {
        id: 'block-e2',
        type: 'link',
        title: 'SS27 Capsule Pre-Order',
        subtitle: 'Limited production run of 150 pieces worldwide',
        destinationUrl: 'https://sarahvogel.studio/shop',
        isActive: true,
        isSpotlight: true,
        sortOrder: 2,
        metadata: { price: 'From €320' }
      },
      {
        id: 'block-e3',
        type: 'link',
        title: 'Editorial Portfolio & Press Kit',
        subtitle: 'High-res tear sheets & commercial campaigns',
        destinationUrl: 'https://sarahvogel.studio/press',
        isActive: true,
        sortOrder: 3
      },
      {
        id: 'block-e4',
        type: 'whatsapp_chat',
        title: 'VIP Concierge & Booking Inquiries',
        subtitle: 'Direct messaging for private styling & campaigns',
        destinationUrl: 'https://wa.me/33612345678?text=Hi%20Sarah,%20I%20am%20inquiring%20about%20booking',
        isActive: true,
        sortOrder: 4,
        metadata: { phone: '+33 6 12 34 56 78', prefilledMessage: 'Hi Sarah, I would like to inquire about booking.' }
      }
    ]
  };
