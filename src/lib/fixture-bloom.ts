import type { CreatorProfile } from './types';

export const bloom: CreatorProfile = {
    id: 'profile-bloom-local',
    timezone: 'America/New_York',
    username: 'bloomroasters',
    displayName: 'Bloom Coffee & Roastery',
    bio: 'Micro-lot specialty coffee, natural wines, and sourdough pastries in SoHo. Open 7 days a week.',
    avatarUrl: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=400&q=80',
    archetypeId: 'local',
    planStatus: 'pro',
    trialEndsAt: '2026-11-01T00:00:00Z',
    isVerified: true,
    socials: [
      { platform: 'instagram', url: 'https://instagram.com/bloomroasters', handle: '@bloomroasters' },
      { platform: 'whatsapp', url: 'https://wa.me/12125550199', handle: '+1 (212) 555-0199' }
    ],
    themeConfig: {
      accentColor: '#10b981',
      glassmorphism: false,
      badgeEnabled: false
    },
    blocks: [
      {
        id: 'block-l1',
        type: 'store_hours',
        title: 'Operating Hours & Schedule',
        subtitle: 'SoHo Flagship Store',
        isActive: true,
        sortOrder: 1,
        metadata: {
          operatingHours: [
            { days: 'Mon – Fri', open: '07:00', close: '18:00' },
            { days: 'Sat – Sun', open: '08:00', close: '19:00' }
          ]
        }
      },
      {
        id: 'block-l2',
        type: 'whatsapp_chat',
        title: 'Order Ahead & Catering WhatsApp',
        subtitle: 'Tap to chat with our baristas for pick-up or events',
        destinationUrl: 'https://wa.me/12125550199?text=Hi%20Bloom,%20I%20would%20like%20to%20place%20an%20order',
        isActive: true,
        isSpotlight: true,
        sortOrder: 2,
        metadata: {
          phone: '+1 (212) 555-0199',
          prefilledMessage: 'Hi Bloom! I would like to place a pickup order.'
        }
      },
      {
        id: 'block-l3',
        type: 'map_location',
        title: 'Find Our Roastery',
        subtitle: '428 Broome St, New York, NY 10013',
        destinationUrl: 'https://maps.google.com/?q=428+Broome+St+New+York+NY',
        isActive: true,
        sortOrder: 3,
        metadata: {
          address: '428 Broome St, New York, NY 10013'
        }
      },
      {
        id: 'block-l4',
        type: 'link',
        title: 'Download Seasonal Menu (PDF)',
        subtitle: 'Single-origin espresso, pour-overs, and daily bakery items',
        destinationUrl: 'https://bloomroasters.com/menu.pdf',
        isActive: true,
        sortOrder: 4,
        metadata: { badgeText: 'Summer 2026' }
      },
      {
        id: 'block-l5',
        type: 'link',
        title: 'Whole Bean Coffee Subscriptions',
        subtitle: 'Freshly roasted beans delivered to your door every 2 weeks',
        destinationUrl: 'https://bloomroasters.com/subscribe',
        isActive: true,
        sortOrder: 5,
        metadata: { price: 'From $19/mo' }
      }
    ]
  };
