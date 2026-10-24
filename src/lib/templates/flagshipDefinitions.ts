import type { ThemeConfig } from '../types';
import type { TemplateId } from './catalog';
import type { TemplateDefinition } from './types';

const THEMES: Partial<Record<TemplateId, ThemeConfig>> = {
  frame: {
    composition: 'frame:v2', bgColor: '#121514', titleColor: '#F6F5F1', bioColor: '#BEC4BD', accentColor: '#D4CEBF',
    fontFamily: 'inter', titleFontFamily: 'dm-serif', headerLayout: 'hero', contentLayout: 'editorial',
    buttonStyle: 'outline', buttonColor: '#29352F', buttonBorderColor: '#657067', buttonTextColor: '#F6F5F1',
  },
  sound: {
    composition: 'sound:v2', bgColor: '#111313', titleColor: '#F5F5EF', bioColor: '#BEC6B7', accentColor: '#D7F34B',
    fontFamily: 'inter', titleFontFamily: 'big-shoulders', contentLayout: 'stack',
    buttonStyle: 'outline', buttonColor: '#25301E', buttonBorderColor: '#606A52', buttonTextColor: '#F5F5EF', socialIconColor: '#D7F34B',
  },
  journal: {
    composition: 'journal:v2', bgColor: '#F8F5EC', titleColor: '#252320', bioColor: '#605A54', accentColor: '#8B3338',
    fontFamily: 'crimson', titleFontFamily: 'instrument-serif', headerLayout: 'classic', contentLayout: 'editorial',
    buttonStyle: 'outline', buttonColor: '#EAE2D1', buttonBorderColor: '#9C9387', buttonTextColor: '#252320',
  },
  table: {
    composition: 'table:v2', bgColor: '#431D27', titleColor: '#FFF7E8', bioColor: '#DDC7BF', accentColor: '#EDC878',
    fontFamily: 'crimson', titleFontFamily: 'fraunces', headerLayout: 'banner', contentLayout: 'directory',
    buttonStyle: 'outline', buttonColor: '#6C3543', buttonBorderColor: '#AB8B84', buttonTextColor: '#FFF7E8', socialIconColor: '#EDC878',
  },
};

export function flagshipDefinition(definition: TemplateDefinition): TemplateDefinition {
  const theme = THEMES[definition.id];
  if (!theme) return definition;
  const next = { ...definition, themeConfig: { ...definition.themeConfig, ...theme } };
  if (definition.id === 'frame' || definition.id === 'table') {
    next.coverImageField = { label: definition.id === 'frame' ? 'Opening photograph' : 'Your place', hint: 'Optional. Choose a landscape photograph; the page also works without one.', aspect: 1.5 };
  }
  const imageBlock = definition.id === 'frame' ? 'photographs' : definition.id === 'sound' ? 'release' : definition.id === 'journal' ? 'latest-essay' : 'dish';
  next.quickStartFields = [...next.quickStartFields, {
    key: `${imageBlock}-image`, blockKey: imageBlock, type: 'image', property: 'thumbnailUrl',
    label: definition.id === 'sound' ? 'Release artwork' : definition.id === 'journal' ? 'Essay image' : 'Featured image',
    optional: true, aspect: definition.id === 'sound' ? 1 : 1.5, hint: 'Your own image. You can finish without it.',
  }];
  return next;
}
