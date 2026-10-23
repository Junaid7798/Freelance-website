import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const PROFESSIONAL_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'press', archetypeId: 'editorial',
    themeConfig: templateTheme('press', {
      presentation: 'publication', contentLayout: 'editorial', bgColor: '#F4ECE3', accentColor: '#AF3E34', titleColor: '#3E3029', bioColor: '#7C675B',
      buttonStyle: 'outline', buttonColor: '#F4ECE3', buttonTextColor: '#3E3029', buttonBorderColor: '#BAA48E', buttonShape: 'square',
      fontFamily: 'inter', titleFontFamily: 'playfair', headerLayout: 'banner', profileLayout: 'left-aligned',
      avatarShape: 'square', avatarSize: 'small', contentWidth: 'wide', density: 'comfortable', socialIconColor: '#AF3E34', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('biography', 'header_text', 'In a few words'),
      starterBlock('press-kit', 'link', 'The press kit', 'Biography, approved images, and essential details.', { isSpotlight: true }),
      starterBlock('coverage-heading', 'header_text', 'Selected coverage'),
      starterBlock('coverage', 'link', 'A recent feature'),
      starterBlock('press-contact', 'link', 'For interviews and press inquiries'),
    ],
    quickStartFields: [
      { key: 'press-kit', label: 'Your externally hosted press kit' },
      { key: 'short-biography', blockKey: 'biography', property: 'subtitle', type: 'text', label: 'Your short biography' },
      { key: 'press-contact', label: 'Press contact page', optional: true },
      { key: 'coverage', label: 'Your recent coverage', optional: true },
    ],
  },
  {
    id: 'resume', archetypeId: 'editorial',
    themeConfig: templateTheme('resume', {
      presentation: 'professional', contentLayout: 'editorial', bgColor: '#EDF2F4', accentColor: '#3D6173', titleColor: '#273B49', bioColor: '#566C78',
      buttonStyle: 'fill', buttonColor: '#FFFFFF', buttonTextColor: '#273B49', buttonBorderColor: '#BCCDD5', buttonShape: 'rounded',
      fontFamily: 'inter', titleFontFamily: 'geist', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'circle', avatarSize: 'medium', contentWidth: 'comfortable', density: 'comfortable', socialIconColor: '#3D6173', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('contact', 'link', 'Start a conversation', 'Get in touch about your next opportunity.', { isSpotlight: true }),
      starterBlock('experience', 'header_text', 'Experience'),
      starterBlock('proof-heading', 'header_text', 'A little proof'),
      starterBlock('selected-project', 'bento_card', 'Selected work'),
      starterBlock('resume-file', 'link', 'Read my resume', 'Open the full document.'),
    ],
    quickStartFields: [
      { key: 'contact', label: 'Your contact or professional profile link' },
      { key: 'experience-copy', blockKey: 'experience', property: 'subtitle', type: 'text', label: 'Your role and experience' },
      { key: 'selected-project', label: 'A project you are proud of', optional: true },
      { key: 'resume-file', label: 'Your externally hosted resume', optional: true },
    ],
  },
];
