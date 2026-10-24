import type { ThemeConfig } from '../types';
import type { TemplateId } from './catalog';
import type { TemplateDefinition, TemplateSetupField } from './types';

const THEMES: Partial<Record<TemplateId, ThemeConfig>> = {
  canvas: {
    composition: 'canvas:v2', bgColor: '#F4F1E8', titleColor: '#16181F', bioColor: '#55584F', accentColor: '#2A44D4',
    titleFontFamily: 'dm-serif', fontFamily: 'geist', headerLayout: 'classic', contentLayout: 'grid', contentWidth: 'wide',
    buttonStyle: 'fill', buttonColor: '#16181F', buttonTextColor: '#F4F1E8', buttonBorderColor: '#16181F', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#16181F', avatarShape: 'rounded', avatarSize: 'medium',
  },
  learn: {
    composition: 'learn:v2', bgColor: '#E9EFEF', titleColor: '#12333B', bioColor: '#4B6469', accentColor: '#A9470F',
    titleFontFamily: 'crimson', fontFamily: 'outfit', headerLayout: 'hero', contentLayout: 'stack', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#12333B', buttonTextColor: '#FFFFFF', buttonBorderColor: '#12333B', buttonShape: 'rounded-lg',
    profileLayout: 'left-aligned', socialIconColor: '#12333B', avatarShape: 'circle', avatarSize: 'medium',
  },
  index: {
    composition: 'index:v2', bgColor: '#F3F3EF', titleColor: '#15171B', bioColor: '#565A62', accentColor: '#4533C9',
    titleFontFamily: 'jetbrains', fontFamily: 'inter', headerLayout: 'classic', contentLayout: 'directory', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#15171B', buttonTextColor: '#F3F3EF', buttonBorderColor: '#15171B', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#15171B', avatarShape: 'square', avatarSize: 'small', density: 'comfortable',
  },
  press: {
    composition: 'press:v2', bgColor: '#F1EDE4', titleColor: '#111214', bioColor: '#5A5750', accentColor: '#B3261E',
    titleFontFamily: 'playfair', fontFamily: 'inter', headerLayout: 'hero', contentLayout: 'editorial', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#111214', buttonTextColor: '#F1EDE4', buttonBorderColor: '#111214', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#111214', avatarShape: 'square', avatarSize: 'medium',
  },
  motion: {
    composition: 'motion:v2', bgColor: '#0F1114', titleColor: '#F3EEE4', bioColor: '#B4B0A6', accentColor: '#E2A34B',
    titleFontFamily: 'outfit', fontFamily: 'geist', headerLayout: 'banner', contentLayout: 'stack', contentWidth: 'wide',
    buttonStyle: 'fill', buttonColor: '#E2A34B', buttonTextColor: '#0F1114', buttonBorderColor: '#E2A34B', buttonShape: 'square',
    profileLayout: 'centered', socialIconColor: '#E2A34B', avatarShape: 'circle', avatarSize: 'small',
  },
};

interface ImageInput { blockKey: string; label: string; aspect: number }

/** Optional owner images. Each is declared per template so a starter can never accept anything else. */
const IMAGE_BLOCKS: Partial<Record<TemplateId, readonly ImageInput[]>> = {
  canvas: [
    { blockKey: 'selected-work', label: 'Your featured project image', aspect: 1.5 },
    { blockKey: 'case-study', label: 'Your second project image', aspect: 1.33 },
  ],
  learn: [{ blockKey: 'lesson-one', label: 'Your first lesson image', aspect: 1.5 }],
  index: [{ blockKey: 'first-resource', label: 'Your resource image', aspect: 1 }],
  press: [{ blockKey: 'coverage', label: 'Your coverage image', aspect: 1.5 }],
  motion: [{ blockKey: 'latest-film', label: 'A frame from your latest film', aspect: 2.39 }],
};

const COVER_FIELDS: Partial<Record<TemplateId, NonNullable<TemplateDefinition['coverImageField']>>> = {
  learn: { label: 'A photograph from your teaching', aspect: 2, hint: 'Optional. Use your own photograph; the course page also works without one.' },
  press: { label: 'Your press photograph', aspect: 2.2, hint: 'Optional. A wide photograph appears beneath your masthead; your avatar remains a separate portrait.' },
  motion: { label: 'A frame from your work', aspect: 2.39, hint: 'Optional. A wide still opens the page; the title card works without it.' },
};

export function thirdBatchDefinition(definition: TemplateDefinition): TemplateDefinition {
  const theme = THEMES[definition.id];
  if (!theme) return definition;
  const images = IMAGE_BLOCKS[definition.id] ?? [];
  const fields: TemplateSetupField[] = images.map(image => ({
    key: `${image.blockKey}-image`, blockKey: image.blockKey, property: 'thumbnailUrl', type: 'image', label: image.label,
    optional: true, aspect: image.aspect, hint: 'Optional. The design also works without an image.',
  }));
  const next: TemplateDefinition = { ...definition, themeConfig: { ...definition.themeConfig, ...theme },
    quickStartFields: [...definition.quickStartFields, ...fields] };
  const cover = COVER_FIELDS[definition.id];
  if (cover) next.coverImageField = cover;
  return next;
}
