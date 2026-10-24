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
  relay: {
    composition: 'relay:v2', bgColor: '#1B2566', titleColor: '#F4EFE4', bioColor: '#C3C8E6', accentColor: '#FF9A7A',
    titleFontFamily: 'space-grotesk', fontFamily: 'inter', headerLayout: 'classic', contentLayout: 'stack', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#FF9A7A', buttonTextColor: '#1B2566', buttonBorderColor: '#FF9A7A', buttonShape: 'rounded-lg',
    profileLayout: 'left-aligned', socialIconColor: '#F4EFE4', avatarShape: 'rounded', avatarSize: 'large',
  },
  corner: {
    composition: 'corner:v2', bgColor: '#E9ECD9', titleColor: '#2E3A24', bioColor: '#55634A', accentColor: '#A44624',
    titleFontFamily: 'fraunces', fontFamily: 'outfit', headerLayout: 'hero', contentLayout: 'stack', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#2E3A24', buttonTextColor: '#F4F5E8', buttonBorderColor: '#2E3A24', buttonShape: 'rounded-lg',
    profileLayout: 'centered', socialIconColor: '#2E3A24', avatarShape: 'circle', avatarSize: 'medium',
  },
  launch: {
    composition: 'launch:v2', bgColor: '#F1F4E8', titleColor: '#0F2A1F', bioColor: '#4B5E52', accentColor: '#17794A',
    titleFontFamily: 'geist', fontFamily: 'inter', headerLayout: 'hero', contentLayout: 'stack', contentWidth: 'compact',
    buttonStyle: 'fill', buttonColor: '#0F2A1F', buttonTextColor: '#FFFFFF', buttonBorderColor: '#0F2A1F', buttonShape: 'pill',
    profileLayout: 'centered', socialIconColor: '#0F2A1F', avatarShape: 'rounded', avatarSize: 'small',
  },
  club: {
    composition: 'club:v2', bgColor: '#FBE3D2', titleColor: '#2B1B12', bioColor: '#6B4A38', accentColor: '#2F6B57',
    titleFontFamily: 'outfit', fontFamily: 'outfit', headerLayout: 'hero', contentLayout: 'grid', contentWidth: 'comfortable',
    buttonStyle: 'hard-shadow', buttonColor: '#2F6B57', buttonTextColor: '#FFFFFF', buttonBorderColor: '#2B1B12', buttonShape: 'rounded-lg',
    profileLayout: 'left-aligned', socialIconColor: '#2B1B12', avatarShape: 'rounded', avatarSize: 'medium',
  },
  practice: {
    composition: 'practice:v2', bgColor: '#F3EEF2', titleColor: '#2B2230', bioColor: '#5F5368', accentColor: '#7A3E83',
    titleFontFamily: 'instrument-serif', fontFamily: 'inter', headerLayout: 'classic', contentLayout: 'editorial', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#7A3E83', buttonTextColor: '#FFFFFF', buttonBorderColor: '#7A3E83', buttonShape: 'rounded',
    profileLayout: 'left-aligned', socialIconColor: '#2B2230', avatarShape: 'rounded', avatarSize: 'large',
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
  relay: [
    { blockKey: 'latest-episode', label: 'Your episode artwork', aspect: 1 },
    { blockKey: 'episode-two', label: 'Another episode’s artwork', aspect: 1 },
  ],
  corner: [{ blockKey: 'welcome', label: 'A photograph of your place', aspect: 1.5 }],
  launch: [{ blockKey: 'story', label: 'A picture of your project', aspect: 1.5 }],
  club: [{ blockKey: 'meetup', label: 'A photograph from a meetup', aspect: 1.5 }],
  practice: [{ blockKey: 'services', label: 'A photograph of your work', aspect: 1.5 }],
};

const COVER_FIELDS: Partial<Record<TemplateId, NonNullable<TemplateDefinition['coverImageField']>>> = {
  learn: { label: 'A photograph from your teaching', aspect: 2, hint: 'Optional. Use your own photograph; the course page also works without one.' },
  press: { label: 'Your press photograph', aspect: 2.2, hint: 'Optional. A wide photograph appears beneath your masthead; your avatar remains a separate portrait.' },
  motion: { label: 'A frame from your work', aspect: 2.39, hint: 'Optional. A wide still opens the page; the title card works without it.' },
  corner: { label: 'A photograph of your place', aspect: 0.8, hint: 'Optional. It is shown in an arch above your name; the welcome also works without it.' },
  launch: { label: 'A picture of your product', aspect: 1.7, hint: 'Optional. It sits beneath the header; the page works without it.' },
  club: { label: 'A photograph of your community', aspect: 1.6, hint: 'Optional. It opens the page above your name.' },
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
