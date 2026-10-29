import { templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const SIMPLE_SHOP_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'shelf', archetypeId: 'bento',
    themeConfig: templateTheme('shelf', {
      presentation: 'commerce', composition: 'shelf:v2', contentLayout: 'stack', productView: 'compact',
      bgColor: '#FAFAF7', titleColor: '#1D2420', bioColor: '#3E4A44', accentColor: '#3159D8',
      buttonStyle: 'outline', buttonColor: '#FFFFFF', buttonTextColor: '#1D2420', buttonBorderColor: '#D5DBD6', buttonShape: 'rounded',
      fontFamily: 'geist', titleFontFamily: 'space-grotesk', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'circle', avatarSize: 'small', contentWidth: 'comfortable', density: 'compact', socialIconColor: '#3159D8', coverImageUrl: '',
    }),
    starterBlocks: [],
    quickStartFields: [],
  },
  {
    id: 'ledger', archetypeId: 'bento',
    themeConfig: templateTheme('ledger', {
      presentation: 'commerce', composition: 'ledger:v2', contentLayout: 'editorial', productView: 'price-list', catalogImageMode: 'hide',
      bgColor: '#FAF6ED', titleColor: '#2A231E', bioColor: '#5C5148', accentColor: '#8D3A2D',
      buttonStyle: 'outline', buttonColor: '#FAF6ED', buttonTextColor: '#2A231E', buttonBorderColor: '#E6DCC8', buttonShape: 'square',
      fontFamily: 'geist', titleFontFamily: 'instrument-serif', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'circle', avatarSize: 'small', contentWidth: 'comfortable', density: 'compact', socialIconColor: '#8D3A2D', coverImageUrl: '',
    }),
    starterBlocks: [],
    quickStartFields: [],
  },
];
