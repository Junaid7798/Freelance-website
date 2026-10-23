import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const BUSINESS_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'corner', archetypeId: 'local',
    themeConfig: templateTheme('corner', {
      presentation: 'hospitality', contentLayout: 'stack', bgColor: '#EDF0E3', accentColor: '#4C643C', titleColor: '#303D2A', bioColor: '#5F6B53',
      buttonStyle: 'fill', buttonColor: '#DEE5CF', buttonTextColor: '#303D2A', buttonBorderColor: '#B4C29E', buttonShape: 'rounded-lg',
      fontFamily: 'outfit', titleFontFamily: 'dm-serif', headerLayout: 'banner', profileLayout: 'centered',
      avatarSize: 'small', avatarShape: 'circle', density: 'comfortable', contentWidth: 'comfortable', socialIconColor: '#4C643C', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('welcome', 'bento_card', 'A warm welcome', 'Make yourself at home.', { metadata: { colSpan: 2 } }),
      starterBlock('menu', 'link', 'Our seasonal menu', 'Something fresh, made with care.'),
      starterBlock('hours', 'store_hours', 'Come say hello', 'Add your opening hours.'),
      starterBlock('location', 'map_location', 'Find your way here', 'Add your address and directions.'),
    ],
    quickStartFields: [{ key: 'menu', label: 'Your menu' }, { key: 'welcome', label: 'Your website' }, { key: 'location', label: 'Directions to you' }],
  },
  {
    id: 'practice', archetypeId: 'local',
    themeConfig: templateTheme('practice', {
      presentation: 'professional', contentLayout: 'editorial', bgColor: '#EDEFE8', accentColor: '#3C6651', titleColor: '#283E30', bioColor: '#5A6A59',
      buttonStyle: 'fill', buttonColor: '#3C6651', buttonTextColor: '#FFFFFF', buttonBorderColor: '#3C6651', buttonShape: 'rounded',
      fontFamily: 'inter', titleFontFamily: 'playfair', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarSize: 'medium', avatarShape: 'circle', density: 'comfortable', contentWidth: 'compact', socialIconColor: '#3C6651', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('appointments', 'link', 'Book a conversation', 'A little time to find your next step.', { isSpotlight: true }),
      starterBlock('services', 'bento_card', 'Support, shaped around you', 'Explore the ways we can work together.'),
      starterBlock('approach', 'link', 'A thoughtful approach', 'Clear advice, practical progress.'),
      starterBlock('contact', 'whatsapp_chat', 'Ask a question', 'Add your business contact details.'),
    ],
    quickStartFields: [{ key: 'appointments', label: 'Your booking page' }, { key: 'services', label: 'Your services' }, { key: 'approach', label: 'Your approach' }],
  },
];
