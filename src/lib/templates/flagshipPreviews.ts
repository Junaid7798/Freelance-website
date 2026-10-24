import type { TemplatePreviewContent } from './types';

export const FLAGSHIP_PREVIEWS: Record<'persona' | 'frame' | 'sound' | 'table', TemplatePreviewContent> = {
  persona: {
    displayName: 'Mika Park', bio: 'A curious life, collected. Travel, small rituals & things worth sharing.',
    avatarUrl: '/showcase/premium/persona-avatar.webp', coverImageUrl: '/showcase/premium/persona-cover.webp',
    blocks: {
      'latest-project': { title: 'The art of taking it slow', subtitle: 'A field guide to my favorite kind of weekend.', thumbnailUrl: '/showcase/premium/persona-work-1.webp' },
      recommendations: { title: 'My considered collection', subtitle: 'Good things, found along the way.' },
      community: { title: 'Meet me on Instagram', subtitle: 'The little moments in between.' },
    },
  },
  frame: {
    displayName: 'Noa Ellis', bio: 'Photographs of quiet places. Available for editorial stories & commissions.',
    avatarUrl: '/showcase/premium/frame-avatar.webp', coverImageUrl: '/showcase/premium/frame-cover.webp',
    blocks: {
      photographs: { title: 'The shape of stillness', subtitle: 'Architecture & the spaces between.', thumbnailUrl: '/showcase/premium/frame-work-1.webp' },
      'second-series': { title: 'Passing through', subtitle: 'People, streets, ordinary magic.', thumbnailUrl: '/showcase/premium/frame-work-2.webp' },
      'latest-chapter': { title: 'Notes from the road', subtitle: 'A visual journal, kept slowly.' },
      commissions: { title: 'Let’s make something', subtitle: 'Editorial, portraits & considered collaborations.' },
    },
  },
  sound: {
    displayName: 'Sol Sessions', bio: 'Electronic textures. Human feeling. Independent sounds from Bristol.',
    avatarUrl: '/showcase/premium/sound-avatar.webp',
    blocks: {
      release: { title: 'Between places', subtitle: 'The new EP · Four tracks, one late night.', thumbnailUrl: '/showcase/premium/sound-cover.webp', metadata: { colSpan: 2, badgeText: 'NEW RELEASE' } },
      sessions: { title: 'Live from the studio', subtitle: 'An intimate session, recorded in one take.', thumbnailUrl: '/showcase/premium/sound-work-1.webp' },
      tickets: { title: 'Find us in the room', subtitle: 'Live dates & tickets.' },
      track: { title: 'A first listen', subtitle: 'An excerpt from Between places.' },
      'live-date': { title: 'A night between places', metadata: { date: '2027-04-16', venue: 'The Listening Room', city: 'Bristol', ticketStatus: 'on_sale' } },
    },
  },
  table: {
    displayName: 'The Little Table', bio: 'Seasonal plates. Natural wine. A little place to linger.',
    avatarUrl: '/showcase/premium/table-avatar.webp', coverImageUrl: '/showcase/premium/table-cover.webp',
    blocks: {
      reserve: { title: 'Pull up a chair', subtitle: 'Make a reservation for your next good evening.' },
      'menu-heading': { title: 'A taste of the season', subtitle: 'A few favorites from our kitchen.' },
      dish: { title: 'Roasted garden squash', subtitle: 'Herbed grains, whipped ricotta, toasted seeds.', thumbnailUrl: '/showcase/premium/table-work-1.webp', metadata: { price: '$18' } },
      'another-dish': { title: 'Warm apple cake', subtitle: 'Brown butter, orchard apples, vanilla cream.', thumbnailUrl: '/showcase/premium/table-work-2.webp', metadata: { price: '$8' } },
      'visit-heading': { title: 'Stay a little longer' },
      hours: { metadata: { operatingHours: [{ days: 'Tuesday – Saturday', open: '12:00', close: '22:00' }] } },
      location: { title: 'Find our little corner', subtitle: 'Illustrative restaurant address', metadata: { address: '12 Example Lane, Bristol' } },
    },
  },
};
