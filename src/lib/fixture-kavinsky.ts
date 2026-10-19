import type { CreatorProfile } from './types';

export const kavinsky: CreatorProfile = {
    id: 'profile-kavinsky-sonic',
    username: 'kavinsky',
    displayName: 'KAVINSKY // AUDIO',
    bio: 'Electronic producer & film score composer. Releasing "NIGHTCALL 2026" on Casablanca Records. Global tour tickets below.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    archetypeId: 'sonic',
    planStatus: 'pro',
    trialEndsAt: '2026-11-01T00:00:00Z',
    isVerified: true,
    socials: [
      { platform: 'spotify', url: 'https://open.spotify.com/artist/0V0h1v8mR1fRkQ', handle: 'Spotify' },
      { platform: 'youtube', url: 'https://youtube.com/@kavinskyofficial', handle: 'YouTube' },
      { platform: 'instagram', url: 'https://instagram.com/kavinsky', handle: 'Instagram' }
    ],
    themeConfig: {
      accentColor: '#ff2d55',
      glassmorphism: true,
      badgeEnabled: false
    },
    blocks: [
      {
        id: 'block-s1',
        type: 'audio_track',
        title: 'Nightcall (2026 Hyper-Remaster)',
        subtitle: 'Single · Casablanca Records',
        destinationUrl: 'https://open.spotify.com/track/0V0h1v8mR1fRkQ',
        thumbnailUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=500&q=80',
        isActive: true,
        isSpotlight: true,
        sortOrder: 1,
        metadata: {
          duration: '3:42',
          badgeText: 'Now Streaming'
        }
      },
      {
        id: 'block-s2',
        type: 'tour_date',
        title: 'Red Rocks Amphitheatre',
        subtitle: 'Denver, CO — with Justice & Gesaffelstein',
        destinationUrl: 'https://axs.com',
        isActive: true,
        sortOrder: 2,
        metadata: {
          date: 'NOV 14',
          city: 'Denver, CO',
          venue: 'Red Rocks',
          ticketStatus: 'selling_fast'
        }
      },
      {
        id: 'block-s3',
        type: 'tour_date',
        title: 'Printworks Night Sessions',
        subtitle: 'London, UK — 6-Hour Extended Set',
        destinationUrl: 'https://ra.co',
        isActive: true,
        sortOrder: 3,
        metadata: {
          date: 'DEC 02',
          city: 'London, UK',
          venue: 'Printworks',
          ticketStatus: 'on_sale'
        }
      },
      {
        id: 'block-s4',
        type: 'tour_date',
        title: 'Berghain / Panorama Bar',
        subtitle: 'Berlin, DE — Special Showcase',
        destinationUrl: 'https://berghain.berlin',
        isActive: true,
        sortOrder: 4,
        metadata: {
          date: 'DEC 31',
          city: 'Berlin, DE',
          venue: 'Panorama Bar',
          ticketStatus: 'sold_out'
        }
      },
      {
        id: 'block-s5',
        type: 'link',
        title: 'Limited Edition 180g Heavy Vinyl',
        subtitle: 'First pressing limited to 1,000 hand-numbered copies',
        destinationUrl: 'https://bandcamp.com',
        isActive: true,
        sortOrder: 5,
        metadata: { price: '$38' }
      }
    ]
  };
