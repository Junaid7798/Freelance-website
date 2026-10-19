import type { ArchetypeId } from '../types';

export type ExampleKey = 'stack' | 'story' | 'player' | 'shop';

export interface LandingExample {
  key: ExampleKey;
  archetypeId: ArchetypeId;
  label: string;
  name: string;
  category: string;
  heading: string;
  description: string;
  color: string;
  avatar: string;
  artwork: string;
}

export const LANDING_EXAMPLES: readonly LandingExample[] = [
  { key: 'stack', archetypeId: 'bento', label: 'Stack', name: 'Ari Lane', category: 'For the many things you do',
    heading: 'All your sides. One good home.',
    description: 'A thoughtful home for your work, your ideas, and whatever comes next.', color: '#D9DDC4',
    avatar: '/showcase/stack-avatar.webp', artwork: '/showcase/stack-work.webp' },
  { key: 'story', archetypeId: 'editorial', label: 'Story', name: 'Noa Ellis', category: 'For a point of view',
    heading: 'Your story. Beautifully told.',
    description: 'Make an introduction with an editorial cover and room for your perspective.', color: '#E5D9CA',
    avatar: '/showcase/story-avatar.webp', artwork: '/showcase/story-work.webp' },
  { key: 'player', archetypeId: 'sonic', label: 'Player', name: 'Sol Sessions', category: 'For the sound you make',
    heading: 'Made to be heard. And found.',
    description: 'Bring releases, listening links, and your next show into one considered space.', color: '#C8CDDC',
    avatar: '/showcase/player-avatar.webp', artwork: '/showcase/player-work.webp' },
  { key: 'shop', archetypeId: 'local', label: 'Shop', name: 'Sunday Studio', category: 'For your corner of the world',
    heading: 'A welcome before the welcome.',
    description: 'Put your menu, opening hours, and a warm welcome in easy reach.', color: '#D9C7AF',
    avatar: '/showcase/shop-avatar.webp', artwork: '/showcase/shop-work.webp' },
];
