import type { TemplateId } from './catalog';
import type { TemplatePreviewContent } from './types';
import { FLAGSHIP_PREVIEWS } from './flagshipPreviews';

export const TEMPLATE_PREVIEWS: Record<TemplateId, TemplatePreviewContent> = {
  ...FLAGSHIP_PREVIEWS,
  shelf: { displayName: 'Small Form Studio', bio: 'Objects and editions for everyday spaces.', avatarUrl: '/showcase/premium/shelf-mark.webp', coverImageUrl: '' },
  ledger: { displayName: 'Paper & Field', bio: 'A short list of thoughtfully made goods.', avatarUrl: '/showcase/premium/ledger-mark.webp', coverImageUrl: '' },
  canvas: {
    displayName: 'Ari Lane', bio: 'Independent designer. Objects, interfaces, and the ideas between them.',
    avatarUrl: '/showcase/premium/canvas-avatar.webp',
    blocks: {
      'selected-work': { title: 'Form, in good company', subtitle: 'A study in color, rhythm & useful objects.', thumbnailUrl: '/showcase/premium/canvas-work-1.webp', metadata: { colSpan: 2, badgeText: 'SELECTED WORK' } },
      'case-study': { title: 'A more tactile everyday', subtitle: 'Packaging with a little personality.', thumbnailUrl: '/showcase/premium/canvas-work-2.webp' },
      'studio-notes': { title: 'Notes from the workbench', subtitle: 'What I’m making, trying & thinking about.' },
      'work-together': { title: 'Have a good project in mind?', subtitle: 'Let’s start a conversation.' },
    },
  },
  journal: {
    displayName: 'Ellis Rowan', bio: 'Essays on attention, ordinary days, and learning to look a little closer.',
    avatarUrl: '/showcase/premium/journal-avatar.webp',
    blocks: {
      'latest-essay': { title: 'In praise of ordinary days', subtitle: 'On small rituals, paying attention & finding enough.', thumbnailUrl: '/showcase/premium/journal-work-1.webp', metadata: { badgeText: 'THE LATEST ESSAY' } },
      'reading-list': { title: 'On my reading table', subtitle: 'Five books for a quieter kind of weekend.' },
      archive: { title: 'The collected notes', subtitle: 'An archive of essays to come back to.' },
    },
  },
  motion: {
    displayName: 'June Rivers', bio: 'Short films, human stories, and the moments that ask us to pay attention.',
    avatarUrl: '/showcase/premium/motion-avatar.webp', coverImageUrl: '/showcase/premium/motion-cover.webp',
    blocks: {
      showreel: { title: 'After the city sleeps', subtitle: 'A short film about the lives between the lights.', thumbnailUrl: '/showcase/premium/motion-work-1.webp', metadata: { embedType: 'youtube' } },
      'latest-film': { title: 'A place to begin again', subtitle: 'An observational film, made with patience.', thumbnailUrl: '/showcase/premium/motion-work-2.webp' },
      'behind-scenes': { title: 'Behind the frame', subtitle: 'Location notes, sketches & the making of a film.' },
      commissions: { title: 'Tell the next story together', subtitle: 'Films, commissions & considered collaborations.' },
    },
  },
  corner: {
    displayName: 'Sunday Studio', bio: 'Your neighborhood coffee spot. Slow mornings and something fresh from the oven.',
    avatarUrl: '/showcase/premium/corner-avatar.webp', coverImageUrl: '/showcase/premium/corner-cover.webp',
    blocks: {
      welcome: { title: 'Good mornings, made slowly', subtitle: 'Coffee, warm pastry & a seat by the window.', thumbnailUrl: '/showcase/premium/corner-work-1.webp' },
      menu: { title: 'Something good on the menu', subtitle: 'Seasonal favorites from our little kitchen.' },
      hours: { subtitle: 'Illustrative opening hours', metadata: { operatingHours: [
        { days: 'Monday - Friday', open: '09:00', close: '18:00' }, { days: 'Saturday - Sunday', open: '10:00', close: '16:00' },
      ] } },
      location: { subtitle: 'Illustrative neighborhood address', metadata: { address: '12 Example Lane, Bristol' } },
    },
  },
  practice: {
    displayName: 'Jules Hart', bio: 'Thoughtful strategy for independent businesses. A little clarity goes a long way.',
    avatarUrl: '/showcase/premium/practice-avatar.webp',
    blocks: {
      appointments: { title: 'Let’s talk about what’s next', subtitle: 'Book an introductory conversation.' },
      services: { title: 'A clear path forward', subtitle: 'Positioning, planning & practical support.', thumbnailUrl: '/showcase/premium/practice-work-1.webp' },
      approach: { title: 'The way I work', subtitle: 'Good questions. Shared thinking. Useful next steps.' },
      contact: { subtitle: 'Illustrative business contact', metadata: { phone: '447700900123' } },
    },
  },
  market: {
    displayName: 'Good Form Prints', bio: 'Color, light, and little studies for your walls. Printed in small editions.',
    avatarUrl: '/showcase/premium/market-avatar.webp',
    blocks: {
      collection: { title: 'Small editions. Good company.' },
      product: { title: 'Color study No. 04', subtitle: 'A studio print for a little everyday color.', thumbnailUrl: '/showcase/original-v2/market-product-v2.webp', metadata: { price: '$32', badgeText: 'SMALL EDITION' } },
      'second-product': { title: 'Light in motion', subtitle: 'Warm shapes, printed with care.', thumbnailUrl: '/showcase/premium/market-work-2.webp', metadata: { price: '$24' } },
      shop: { title: 'The whole collection', subtitle: 'Find your next favorite on our shop.' },
    },
  },
  relay: {
    displayName: 'Small Hours', bio: 'Conversations about the things we make and the lives we build around them.',
    avatarUrl: '/showcase/premium/relay-avatar.webp',
    blocks: {
      'latest-episode': { title: 'The work between the work', subtitle: 'Episode 24 · Creative patience, in conversation.', thumbnailUrl: '/showcase/premium/relay-work-1.webp', metadata: { embedType: 'spotify' } },
      'episode-two': { title: 'Making room for curiosity', subtitle: 'Episode 23 · An open mind, a different way.', thumbnailUrl: '/showcase/premium/relay-work-2.webp' },
      subscribe: { title: 'Find your favorite listening spot', subtitle: 'Follow Small Hours in your podcast app.' },
      'suggest-guest': { title: 'Who should we talk to next?', subtitle: 'Send a good person our way.' },
    },
  },
  gather: {
    displayName: 'An Evening of Ideas', bio: 'A small gathering for big questions. Talks, good company, and a little time to think.',
    avatarUrl: '/showcase/premium/gather-avatar.webp', coverImageUrl: '/showcase/original-v2/gather-cover-v2.webp',
    blocks: {
      rsvp: { title: 'Reserve your seat', subtitle: 'Tickets from £12. Places are limited to sixty.', metadata: { date: '2027-05-21', venue: 'The Common Room', city: 'Bristol', ticketStatus: 'selling_fast' } },
      agenda: { subtitle: '18:00 Doors & introductions\n18:30 Three short talks\n19:30 Open conversation\n21:00 Supper & close' },
      venue: { metadata: { address: '14 Harbour Row, Bristol' } },
      questions: { subtitle: 'Access needs, dietary notes or a plus-one.' },
    },
  },
  learn: {
    displayName: 'Field Notes School', bio: 'Practical workshops for curious people. Learn by looking, making, and trying again.',
    avatarUrl: '/showcase/premium/learn-avatar.webp', coverImageUrl: '/showcase/premium/learn-work-1.webp',
    blocks: {
      'course-overview': { title: 'A better way to notice', subtitle: 'A four-part workshop on visual observation and keeping a creative practice.' },
      'lesson-one': { title: 'Start with what is here', subtitle: 'A simple observation exercise.' },
      'lesson-two': { title: 'Follow a small curiosity', subtitle: 'Build a collection of useful questions.' },
      enroll: { title: 'Start noticing more', subtitle: 'Explore the workshop & reserve your place.' },
      trailer: { title: 'A little look inside the workshop', thumbnailUrl: '/showcase/premium/club-work-1.webp', metadata: { embedType: 'youtube' } },
    },
  },
  index: {
    displayName: 'The Useful Index', bio: 'A growing collection of tools, references, and little things that make work better.',
    avatarUrl: '/showcase/premium/index-avatar.webp',
    blocks: {
      'first-resource': { title: 'The independent maker handbook', subtitle: 'A practical place to begin.', thumbnailUrl: '/showcase/premium/index-work-1.webp' },
      tool: { title: 'A calmer project planner', subtitle: 'Make room for the work that matters.' },
      reference: { title: 'The small design library', subtitle: 'Notes on type, color, and composition.' },
    },
  },
  press: {
    displayName: 'Alex Vale', bio: 'Artist, writer, and observer of small things. Press information and selected coverage.',
    avatarUrl: '/showcase/premium/press-avatar.webp', coverImageUrl: '/showcase/premium/press-cover.webp',
    blocks: {
      biography: { subtitle: 'Alex makes work about everyday spaces and the people who give them meaning. Their practice brings writing and visual storytelling together.' },
      coverage: { title: 'In conversation with Common Ground', subtitle: 'On attention, place, and working independently.' },
    },
  },
  club: {
    displayName: 'The Sunday Club', bio: 'A friendly corner for people who like making things and meeting people who do too.',
    avatarUrl: '/showcase/premium/club-avatar.webp', coverImageUrl: '/showcase/premium/club-cover.webp',
    blocks: {
      join: { title: 'There’s a place for you here', subtitle: 'Come make something. Meet your people.' },
      meetup: { title: 'The next Sunday session', subtitle: 'Bring a project. Leave with a new idea.', thumbnailUrl: '/showcase/premium/gather-cover.webp' },
      'community-guide': { title: 'Good company starts with care', subtitle: 'A few shared values for our little community.' },
    },
  },
  resume: {
    displayName: 'Morgan Avery', bio: 'Product designer. Bringing clarity to complex problems and care to everyday details.',
    avatarUrl: '/showcase/original-v2/resume-portrait-v2.webp',
    blocks: {
      experience: { subtitle: '2022 – Present · Senior product designer · Harbour & Pine\n2018 – 2022 · Product designer · Studio Ardent\n2015 – 2018 · Interaction designer · Fieldwork Labs\n2011 – 2015 · BA Design · Westmere College' },
      contact: { title: 'Let’s build something useful', subtitle: 'Open to considered opportunities & collaborations.' },
      'selected-project': { title: 'A more considered everyday', subtitle: 'Research, product strategy & thoughtful details.', thumbnailUrl: '/showcase/premium/resume-work-1.webp' },
    },
  },
  launch: {
    displayName: 'A Little Better', bio: 'Thoughtful tools for plans, projects & the things you want to make time for.',
    avatarUrl: '/showcase/premium/launch-avatar.webp', coverImageUrl: '/showcase/premium/launch-cover.webp',
    blocks: {
      introduction: { title: 'Make room for the good things', subtitle: 'One thoughtful place for plans, projects, and the ideas you keep meaning to start.' },
      'primary-action': { title: 'Meet your next good habit', subtitle: 'Discover the first A Little Better collection.' },
      story: { title: 'Small plans. A better everyday.', subtitle: 'The thinking behind the collection.', thumbnailUrl: '/showcase/premium/launch-work-1.webp' },
    },
  },
};
