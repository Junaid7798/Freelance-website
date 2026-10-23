import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const LEARNING_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'relay', archetypeId: 'sonic',
    themeConfig: templateTheme('relay', {
      presentation: 'media', contentLayout: 'directory', bgColor: '#E5ECE1', accentColor: '#AA4C35', titleColor: '#294036', bioColor: '#586C5E',
      buttonStyle: 'outline', buttonColor: '#D4DECF', buttonTextColor: '#294036', buttonBorderColor: '#A3B29F', buttonShape: 'square',
      fontFamily: 'inter', titleFontFamily: 'dm-serif', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'square', avatarSize: 'small', contentWidth: 'comfortable', density: 'comfortable', socialIconColor: '#AA4C35', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('latest-episode', 'media_embed', 'Start with the latest episode', 'A conversation worth making time for.'),
      starterBlock('episodes-heading', 'header_text', 'More conversations'),
      starterBlock('episode-two', 'link', 'From the episode archive'),
      starterBlock('subscribe', 'link', 'Follow the show', 'Listen in your favorite podcast app.'),
      starterBlock('suggest-guest', 'link', 'Suggest a guest'),
    ],
    quickStartFields: [
      { key: 'episode-media', blockKey: 'latest-episode', property: 'mediaUrl', type: 'media', label: 'Your latest episode link' },
      { key: 'episode-title', blockKey: 'latest-episode', property: 'title', type: 'text', label: 'Episode title' },
      { key: 'subscribe', label: 'Follow your podcast', optional: true },
      { key: 'episode-two', label: 'Another episode', optional: true },
    ],
  },
  {
    id: 'learn', archetypeId: 'editorial',
    themeConfig: templateTheme('learn', {
      presentation: 'publication', contentLayout: 'editorial', bgColor: '#F4EFE0', accentColor: '#596E3B', titleColor: '#344632', bioColor: '#626B52',
      buttonStyle: 'fill', buttonColor: '#DCE3C8', buttonTextColor: '#344632', buttonBorderColor: '#AEBB94', buttonShape: 'rounded',
      fontFamily: 'inter', titleFontFamily: 'playfair', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarSize: 'small', avatarShape: 'circle', contentWidth: 'comfortable', density: 'comfortable', socialIconColor: '#596E3B', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('course-overview', 'header_text', 'A little knowledge goes a long way'),
      starterBlock('enroll', 'link', 'Take the next step', 'See the course and enrollment details.', { isSpotlight: true }),
      starterBlock('lessons-heading', 'header_text', 'Inside the course'),
      starterBlock('lesson-one', 'link', 'Start here'),
      starterBlock('lesson-two', 'link', 'Keep exploring'),
      starterBlock('trailer', 'media_embed', 'Meet your teacher'),
    ],
    quickStartFields: [
      { key: 'enroll', label: 'Your course or enrollment link' },
      { key: 'course-summary', blockKey: 'course-overview', property: 'subtitle', type: 'text', label: 'What will people learn?' },
      { key: 'lesson-one', label: 'Your first lesson or resource', optional: true },
      { key: 'course-video', blockKey: 'trailer', property: 'mediaUrl', type: 'media', label: 'Introductory video', optional: true },
    ],
  },
  {
    id: 'index', archetypeId: 'bento',
    themeConfig: templateTheme('index', {
      presentation: 'publication', contentLayout: 'directory', bgColor: '#F2F4F8', accentColor: '#365EC2', titleColor: '#283B53', bioColor: '#5D6B82',
      buttonStyle: 'outline', buttonShape: 'square', buttonColor: '#F2F4F8', buttonTextColor: '#283B53', buttonBorderColor: '#ADBBD3',
      fontFamily: 'geist', titleFontFamily: 'jetbrains', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'square', avatarSize: 'small', contentWidth: 'wide', density: 'compact', socialIconColor: '#365EC2', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('start-heading', 'header_text', 'Start here'),
      starterBlock('first-resource', 'link', 'A useful starting point'),
      starterBlock('tools-heading', 'header_text', 'Tools & references'),
      starterBlock('tool', 'link', 'A tool worth knowing'),
      starterBlock('reference', 'link', 'Keep this one handy'),
      starterBlock('contribute', 'link', 'Suggest a resource'),
    ],
    quickStartFields: [
      { key: 'resource-name', blockKey: 'first-resource', property: 'title', type: 'text', label: 'Name your first resource' },
      { key: 'first-resource', label: 'Resource link' },
      { key: 'tool', label: 'A useful tool', optional: true },
      { key: 'reference', label: 'Another reference', optional: true },
    ],
  },
];
