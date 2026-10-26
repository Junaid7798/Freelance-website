import type { ThemeConfig } from '../types';
import type { TemplateId } from './catalog';
import type { TemplateDefinition } from './types';

const THEMES: Partial<Record<TemplateId, ThemeConfig>> = {
  persona: {
    composition: 'persona:v2', bgColor: '#F5F1E8', titleColor: '#312A23', bioColor: '#6B6258', accentColor: '#8A3F2D',
    titleFontFamily: 'instrument-serif', fontFamily: 'outfit', headerLayout: 'hero', contentLayout: 'stack', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#312A23', buttonTextColor: '#FFF8EA', buttonBorderColor: '#312A23', buttonShape: 'rounded',
    profileLayout: 'left-aligned', socialIconColor: '#8A3F2D',
  },
  market: {
    composition: 'market:v2', bgColor: '#F7F3E9', titleColor: '#232823', bioColor: '#5F655A', accentColor: '#A83C24',
    titleFontFamily: 'space-grotesk', fontFamily: 'inter', headerLayout: 'classic', contentLayout: 'grid', contentWidth: 'wide',
    buttonStyle: 'fill', buttonColor: '#A83C24', buttonTextColor: '#FFFFFF', buttonBorderColor: '#A83C24', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#A83C24',
  },
  gather: {
    composition: 'gather:v2', bgColor: '#E9E7DC', titleColor: '#173A38', bioColor: '#4E6158', accentColor: '#9B3A2A',
    titleFontFamily: 'big-shoulders', fontFamily: 'inter', headerLayout: 'banner', contentLayout: 'agenda', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#173A38', buttonTextColor: '#F7F5ED', buttonBorderColor: '#173A38', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#173A38',
  },
  resume: {
    composition: 'resume:v2', bgColor: '#F3F1E9', titleColor: '#203A32', bioColor: '#5C6A60', accentColor: '#79602F',
    titleFontFamily: 'fraunces', fontFamily: 'inter', headerLayout: 'classic', contentLayout: 'editorial', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#203A32', buttonTextColor: '#F8F6EE', buttonBorderColor: '#203A32', buttonShape: 'rounded',
    profileLayout: 'left-aligned', socialIconColor: '#203A32', avatarShape: 'rounded', avatarSize: 'medium',
  },
  canvas: {
    composition: 'canvas:v2', bgColor: '#F4F0D7', titleColor: '#1F2430', bioColor: '#555848', accentColor: '#304DD4',
    titleFontFamily: 'space-grotesk', fontFamily: 'geist', headerLayout: 'classic', contentLayout: 'grid', contentWidth: 'wide',
    buttonStyle: 'hard-shadow', buttonColor: '#FCFAEF', buttonTextColor: '#1F2430', buttonBorderColor: '#1F2430', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#304DD4', avatarShape: 'rounded', avatarSize: 'medium',
  },
  motion: {
    composition: 'motion:v2', bgColor: '#14171C', titleColor: '#F4EDE0', bioColor: '#B9BFC1', accentColor: '#E6BD7B',
    titleFontFamily: 'outfit', fontFamily: 'inter', headerLayout: 'banner', contentLayout: 'stack', contentWidth: 'wide',
    buttonStyle: 'outline', buttonColor: '#14171C', buttonTextColor: '#F4EDE0', buttonBorderColor: '#E6BD7B', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#E6BD7B', avatarShape: 'square', avatarSize: 'small',
  },
  press: {
    composition: 'press:v2', bgColor: '#F4ECE3', titleColor: '#33261F', bioColor: '#6E5A4E', accentColor: '#AF3E34',
    titleFontFamily: 'playfair', fontFamily: 'inter', headerLayout: 'banner', contentLayout: 'editorial', contentWidth: 'comfortable',
    buttonStyle: 'fill', buttonColor: '#33261F', buttonTextColor: '#FBF4EA', buttonBorderColor: '#33261F', buttonShape: 'square',
    profileLayout: 'left-aligned', socialIconColor: '#AF3E34', avatarShape: 'square', avatarSize: 'medium',
  },
};

const IMAGE_BLOCKS: Partial<Record<TemplateId, { key: string; label: string; aspect: number }>> = {
  persona: { key: 'latest-project', label: 'Your featured story image', aspect: 1.5 },
  market: { key: 'product', label: 'Your product photograph', aspect: 1 },
  gather: { key: 'rsvp', label: 'Your event image', aspect: 1.5 },
  resume: { key: 'selected-project', label: 'Your selected work image', aspect: 1.5 },
  canvas: { key: 'selected-work', label: 'Your featured project image', aspect: 1.5 },
  motion: { key: 'latest-film', label: 'A still from your latest film', aspect: 1.78 },
  press: { key: 'coverage', label: 'An image for your recent coverage', aspect: 1.33 },
};

export function secondBatchDefinition(definition: TemplateDefinition): TemplateDefinition {
  const theme = THEMES[definition.id];
  const image = IMAGE_BLOCKS[definition.id];
  if (!theme) return definition;
  const next: TemplateDefinition = { ...definition, themeConfig: { ...definition.themeConfig, ...theme },
    quickStartFields: image ? [...definition.quickStartFields, { key: `${image.key}-image`, blockKey: image.key, property: 'thumbnailUrl',
      type: 'image', label: image.label, optional: true, aspect: image.aspect, hint: 'Optional. The design also works without an image.' }] : definition.quickStartFields };
  if (definition.id === 'motion') next.coverImageField = { label: 'A frame from your work', aspect: 2.35, hint: 'Optional. A wide, landscape still; it sits in a cinema-shaped frame.' };
  if (definition.id === 'press') next.coverImageField = { label: 'A press photograph', aspect: 1.78, hint: 'Optional. A landscape image of you or your work.' };
  if (definition.id === 'persona') next.coverImageField = { label: 'Your editorial portrait', aspect: 0.8, hint: 'Optional. Use a portrait photograph; your avatar remains a separate image.' };
  if (definition.id === 'gather') next.coverImageField = { label: 'A photograph for your event', aspect: 1.5, hint: 'Optional. Event details stay editable text.' };
  return next;
}
