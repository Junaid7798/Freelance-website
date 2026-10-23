import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const ARTIST_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'sound', archetypeId: 'sonic',
    themeConfig: templateTheme('sound', {
      presentation: 'media', contentLayout: 'stack', bgColor: '#101622', accentColor: '#B4C8FF', titleColor: '#F0F3FF', bioColor: '#AAB8D1',
      buttonStyle: 'fill', buttonColor: '#202C42', buttonTextColor: '#F0F3FF', buttonBorderColor: '#4E6080', buttonShape: 'rounded-lg',
      fontFamily: 'inter', titleFontFamily: 'space-grotesk', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarSize: 'small', avatarShape: 'circle', density: 'comfortable', contentWidth: 'comfortable', socialIconColor: '#B4C8FF', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('release', 'bento_card', 'Your latest release', 'Your music. One place to listen.', { metadata: { colSpan: 2 } }),
      starterBlock('sessions', 'link', 'Live from the studio', 'Sessions, sketches, and sounds.'),
      starterBlock('tickets', 'link', 'Find the next show', 'See where we are playing next.'),
      starterBlock('track', 'audio_track', 'A first listen', 'A track from the new collection.'),
      starterBlock('live-date', 'tour_date', 'The next show', 'Join us in the room.'),
    ],
    quickStartFields: [
      { key: 'release', label: 'Listen to your release' },
      { key: 'release-title', blockKey: 'release', property: 'title', type: 'text', label: 'Your release title', optional: true },
      { key: 'sessions', label: 'Your live sessions', optional: true },
      { key: 'tickets', label: 'Your show tickets', optional: true },
    ],
  },
  {
    id: 'motion', archetypeId: 'sonic',
    themeConfig: templateTheme('motion', {
      presentation: 'media', contentLayout: 'stack', bgColor: '#20242A', accentColor: '#E6BD7B', titleColor: '#F4EDE0', bioColor: '#B8BDBE',
      buttonStyle: 'outline', buttonShape: 'square', buttonColor: '#2A3038', buttonTextColor: '#F4EDE0', buttonBorderColor: '#62696F',
      fontFamily: 'geist', titleFontFamily: 'outfit', headerLayout: 'banner', profileLayout: 'left-aligned',
      avatarSize: 'small', avatarShape: 'square', density: 'comfortable', contentWidth: 'wide', socialIconColor: '#E6BD7B', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('showreel', 'media_embed', 'Stories in motion', 'A selection of films, moments, and moving images.'),
      starterBlock('latest-film', 'bento_card', 'The latest film', 'A new story, ready to watch.'),
      starterBlock('behind-scenes', 'link', 'Behind the frame', 'The process behind the picture.'),
      starterBlock('commissions', 'link', 'Make the next one together', 'Films, collaborations, and commissions.'),
    ],
    quickStartFields: [{ key: 'showreel-media', blockKey: 'showreel', property: 'mediaUrl', type: 'media', label: 'Your showreel or video link' }, { key: 'latest-film', label: 'Your latest film', optional: true }, { key: 'commissions', label: 'Work with you', optional: true }],
  },
];
