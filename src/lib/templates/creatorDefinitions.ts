import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const CREATOR_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'canvas', archetypeId: 'bento',
    themeConfig: templateTheme('canvas', {
      presentation: 'portfolio', contentLayout: 'grid', bgColor: '#F4F0D7', accentColor: '#304DD4', titleColor: '#242A34', bioColor: '#666958',
      buttonStyle: 'hard-shadow', buttonColor: '#FCFAEF', buttonTextColor: '#242A34', buttonBorderColor: '#3C454A',
      fontFamily: 'geist', titleFontFamily: 'space-grotesk', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'rounded', avatarSize: 'small', density: 'comfortable', contentWidth: 'wide', buttonShape: 'square', socialIconColor: '#304DD4', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('selected-work', 'bento_card', 'Selected work', 'Objects, interfaces, and ideas in progress.', { metadata: { colSpan: 2 } }),
      starterBlock('case-study', 'bento_card', 'A closer look', 'A project, from first sketch to final detail.'),
      starterBlock('studio-notes', 'link', 'Notes from the studio', 'A place for the things I notice.'),
      starterBlock('work-together', 'link', 'Start a project', 'Have something in mind?'),
    ],
    quickStartFields: [{ key: 'selected-work', label: 'Your portfolio' }, { key: 'studio-notes', label: 'Your writing' }, { key: 'work-together', label: 'Work with you' }],
  },
  {
    id: 'persona', archetypeId: 'bento',
    themeConfig: templateTheme('persona', {
      presentation: 'portrait', contentLayout: 'stack', bgColor: '#F6EEE5', accentColor: '#803D29', titleColor: '#35261F', bioColor: '#725C4E',
      buttonStyle: 'glass', buttonColor: '#EDE0D1', buttonTextColor: '#35261F', buttonBorderColor: '#BBA694',
      fontFamily: 'outfit', titleFontFamily: 'dm-serif', headerLayout: 'hero', profileLayout: 'centered',
      avatarSize: 'medium', avatarShape: 'circle', density: 'comfortable', contentWidth: 'compact', buttonShape: 'rounded-lg',
      socialIconColor: '#803D29', socialIconStyle: 'minimal', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('latest-project', 'bento_card', 'What I am making', 'A little curiosity, put into practice.'),
      starterBlock('recommendations', 'link', 'Things I keep coming back to', 'A few favorites, collected for you.'),
      starterBlock('community', 'link', 'Come join the conversation', 'Good company for a curious life.'),
    ],
    quickStartFields: [{ key: 'latest-project', label: 'Your latest project' }, { key: 'recommendations', label: 'Your recommendations' }, { key: 'community', label: 'Your community' }],
  },
];
