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
};

const IMAGE_BLOCKS: Partial<Record<TemplateId, { key: string; label: string; aspect: number }>> = {
  persona: { key: 'latest-project', label: 'Your featured story image', aspect: 1.5 },
  market: { key: 'product', label: 'Your product photograph', aspect: 1 },
  gather: { key: 'rsvp', label: 'Your event image', aspect: 1.5 },
  resume: { key: 'selected-project', label: 'Your selected work image', aspect: 1.5 },
};

export function secondBatchDefinition(definition: TemplateDefinition): TemplateDefinition {
  const theme = THEMES[definition.id];
  const image = IMAGE_BLOCKS[definition.id];
  if (!theme || !image) return definition;
  const next: TemplateDefinition = { ...definition, themeConfig: { ...definition.themeConfig, ...theme },
    quickStartFields: [...definition.quickStartFields, { key: `${image.key}-image`, blockKey: image.key, property: 'thumbnailUrl',
      type: 'image', label: image.label, optional: true, aspect: image.aspect, hint: 'Optional. The design also works without an image.' }] };
  if (definition.id === 'persona') next.coverImageField = { label: 'Your editorial portrait', aspect: 0.8, hint: 'Optional. Use a portrait photograph; your avatar remains a separate image.' };
  if (definition.id === 'gather') next.coverImageField = { label: 'A photograph for your event', aspect: 1.5, hint: 'Optional. Event details stay editable text.' };
  return next;
}
