import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const COMMUNITY_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'gather', archetypeId: 'local',
    themeConfig: templateTheme('gather', {
      presentation: 'poster', contentLayout: 'agenda', bgColor: '#ECE8CE', accentColor: '#5E3B88', titleColor: '#393528', bioColor: '#696348',
      buttonStyle: 'fill', buttonColor: '#5E3B88', buttonTextColor: '#FFFFFF', buttonBorderColor: '#5E3B88', buttonShape: 'square',
      fontFamily: 'outfit', titleFontFamily: 'space-grotesk', headerLayout: 'banner', profileLayout: 'left-aligned',
      avatarShape: 'square', avatarSize: 'small', contentWidth: 'comfortable', density: 'comfortable', socialIconColor: '#5E3B88', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('rsvp', 'tour_date', 'Save your place', 'Join us for an occasion worth sharing.', { isSpotlight: true }),
      starterBlock('agenda', 'header_text', 'The plan for the day'),
      starterBlock('venue', 'map_location', 'Getting here'),
      starterBlock('questions', 'link', 'Ask the organizers'),
    ],
    quickStartFields: [
      { key: 'rsvp', label: 'Your RSVP or ticket link' },
      { key: 'event-date', blockKey: 'rsvp', property: 'date', type: 'date', label: 'Event date' },
      { key: 'event-venue', blockKey: 'rsvp', property: 'venue', type: 'text', label: 'Venue or online meeting name' },
      { key: 'agenda-copy', blockKey: 'agenda', property: 'subtitle', type: 'text', label: 'Your agenda', optional: true },
      { key: 'venue-address', blockKey: 'venue', property: 'address', type: 'address', label: 'Venue address', optional: true },
    ],
  },
  {
    id: 'club', archetypeId: 'bento',
    themeConfig: templateTheme('club', {
      presentation: 'poster', contentLayout: 'grid', bgColor: '#FFE8DC', accentColor: '#3C6757', titleColor: '#563E2B', bioColor: '#805C48',
      buttonStyle: 'hard-shadow', buttonColor: '#F8D4BC', buttonTextColor: '#563E2B', buttonBorderColor: '#6E533F', buttonShape: 'rounded-lg',
      fontFamily: 'outfit', titleFontFamily: 'outfit', headerLayout: 'banner', profileLayout: 'centered',
      avatarSize: 'small', avatarShape: 'rounded', contentWidth: 'wide', density: 'comfortable', socialIconColor: '#3C6757', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('join', 'link', 'Find your people', 'Join the conversation.', { isSpotlight: true }),
      starterBlock('meetup', 'bento_card', 'See you at the next meetup'),
      starterBlock('community-guide', 'bento_card', 'How we make this a good place'),
    ],
    quickStartFields: [
      { key: 'join', label: 'Your community invite or join link' },
      { key: 'meetup', label: 'Your next meetup', optional: true },
      { key: 'community-guide', label: 'Your community guide', optional: true },
    ],
  },
];
