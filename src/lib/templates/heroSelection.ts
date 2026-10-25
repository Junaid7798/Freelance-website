export type HeroTemplateId = 'persona' | 'frame' | 'journal' | 'sound';

export const HERO_STYLES: readonly { id: HeroTemplateId; name: string }[] = [
  { id: 'persona', name: 'Persona' }, { id: 'frame', name: 'Frame' },
  { id: 'journal', name: 'Journal' }, { id: 'sound', name: 'Sound' },
];

export const HERO_IDENTITY = {
  displayName: 'Mika Park', username: 'mika-park',
  bio: 'Creative work, everyday discoveries and a little curiosity.',
  avatarUrl: '/showcase/original-v2/persona-portrait-v2-480.webp',
} as const;

export function readHeroTemplate(value: unknown): HeroTemplateId {
  return HERO_STYLES.find(style => style.id === value)?.id ?? 'persona';
}
