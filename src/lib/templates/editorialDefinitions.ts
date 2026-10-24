import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const EDITORIAL_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'journal', archetypeId: 'editorial',
    themeConfig: templateTheme('journal', {
      presentation: 'publication', contentLayout: 'editorial', bgColor: '#F5EEDC', accentColor: '#773E36', titleColor: '#393026', bioColor: '#786851',
      buttonStyle: 'outline', buttonShape: 'square', buttonColor: '#F5EEDC', buttonTextColor: '#393026', buttonBorderColor: '#BBA98A',
      fontFamily: 'crimson', titleFontFamily: 'playfair', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarSize: 'small', avatarShape: 'circle', density: 'comfortable', contentWidth: 'compact', textSize: 'large', socialIconColor: '#773E36',
    }),
    starterBlocks: [
      starterBlock('latest-essay', 'bento_card', 'The latest essay', 'A closer look at the everyday.'),
      starterBlock('reading-list', 'link', 'On my reading table', 'Books and ideas that stay with me.'),
      starterBlock('archive', 'link', 'From the archive', 'A collection of earlier words.'),
    ],
    quickStartFields: [{ key: 'latest-essay', label: 'Your latest essay' }, { key: 'reading-list', label: 'Your reading list' }, { key: 'archive', label: 'Your writing archive' }],
  },
  {
    id: 'frame', archetypeId: 'editorial',
    themeConfig: templateTheme('frame', {
      presentation: 'portfolio', contentLayout: 'grid', bgColor: '#171C1D', accentColor: '#D2C4A8', titleColor: '#F6F3EA', bioColor: '#B5BAB6',
      buttonStyle: 'outline', buttonColor: '#202728', buttonTextColor: '#F6F3EA', buttonBorderColor: '#5A6562', buttonShape: 'square',
      fontFamily: 'inter', titleFontFamily: 'dm-serif', headerLayout: 'banner', profileLayout: 'left-aligned',
      avatarShape: 'circle', avatarSize: 'small', density: 'comfortable', contentWidth: 'wide', socialIconColor: '#D2C4A8', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('photographs', 'bento_card', 'Through my lens', 'A selection of recent photographs.', { metadata: { colSpan: 2 } }),
      starterBlock('second-series', 'bento_card', 'Another way of seeing', 'A second collection of recent work.'),
      starterBlock('latest-chapter', 'link', 'The latest chapter', 'A visual journal of people and places.'),
      starterBlock('commissions', 'link', 'Make something together', 'Portraits, places, and stories with feeling.'),
    ],
    quickStartFields: [{ key: 'photographs', label: 'Your photographs' }, { key: 'latest-chapter', label: 'Your visual journal' }, { key: 'commissions', label: 'Book a shoot' }],
  },
];
