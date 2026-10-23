import { starterBlock, templateTheme } from './definitionHelpers';
import type { TemplateDefinition } from './types';

export const COMMERCE_DEFINITIONS: TemplateDefinition[] = [
  {
    id: 'market', archetypeId: 'bento',
    themeConfig: templateTheme('market', {
      presentation: 'commerce', contentLayout: 'grid', bgColor: '#FBEBDB', accentColor: '#C34722', titleColor: '#3B2D22', bioColor: '#7C6550',
      buttonStyle: 'fill', buttonColor: '#FFF7EB', buttonTextColor: '#3B2D22', buttonBorderColor: '#D9BD9C', buttonShape: 'square',
      fontFamily: 'outfit', titleFontFamily: 'space-grotesk', headerLayout: 'classic', profileLayout: 'left-aligned',
      avatarShape: 'square', avatarSize: 'small', contentWidth: 'wide', density: 'comfortable', socialIconColor: '#C34722', textSize: 'medium',
    }),
    starterBlocks: [
      starterBlock('collection', 'header_text', 'The collection'),
      starterBlock('product', 'bento_card', 'Featured product', 'Made with care. Ready to find a home.'),
      starterBlock('second-product', 'bento_card', 'Another good find'),
      starterBlock('shop', 'link', 'Explore the whole shop', 'Browse and buy on our shop.'),
      starterBlock('questions', 'link', 'A question before you order?'),
    ],
    quickStartFields: [
      { key: 'product-name', blockKey: 'product', property: 'title', type: 'text', label: 'Your first product' },
      { key: 'product', label: 'Product or checkout link' },
      { key: 'product-price', blockKey: 'product', property: 'price', type: 'price', label: 'Your product price', optional: true },
      { key: 'shop', label: 'Your full shop', optional: true },
    ],
  },
  {
    id: 'table', archetypeId: 'local',
    themeConfig: templateTheme('table', {
      presentation: 'hospitality', contentLayout: 'directory', bgColor: '#F8F0DF', accentColor: '#7A2931', titleColor: '#382B23', bioColor: '#75604D',
      buttonStyle: 'outline', buttonColor: '#F1E5CF', buttonTextColor: '#382B23', buttonBorderColor: '#BBA07D', buttonShape: 'square',
      fontFamily: 'crimson', titleFontFamily: 'dm-serif', headerLayout: 'banner', profileLayout: 'centered',
      avatarShape: 'circle', avatarSize: 'small', contentWidth: 'comfortable', density: 'comfortable', socialIconColor: '#7A2931', textSize: 'large',
    }),
    starterBlocks: [
      starterBlock('reserve', 'link', 'A table for you', 'Reserve with our booking partner.', { isSpotlight: true }),
      starterBlock('menu-heading', 'header_text', 'On the menu'),
      starterBlock('dish', 'bento_card', 'A dish from our kitchen'),
      starterBlock('another-dish', 'bento_card', 'Another seasonal favorite'),
      starterBlock('visit-heading', 'header_text', 'Plan your visit'),
      starterBlock('hours', 'store_hours', 'Opening hours'),
      starterBlock('location', 'map_location', 'Find the restaurant'),
    ],
    quickStartFields: [
      { key: 'reserve', label: 'Your reservation or menu link' },
      { key: 'dish-name', blockKey: 'dish', property: 'title', type: 'text', label: 'Your first menu item' },
      { key: 'dish-price', blockKey: 'dish', property: 'price', type: 'price', label: 'Menu item price' },
      { key: 'address', blockKey: 'location', property: 'address', type: 'address', label: 'Restaurant address', optional: true },
    ],
  },
  {
    id: 'launch', archetypeId: 'bento',
    themeConfig: templateTheme('launch', {
      presentation: 'commerce', contentLayout: 'stack', bgColor: '#E9EDFC', accentColor: '#364BD7', titleColor: '#283566', bioColor: '#5B678E',
      buttonStyle: 'fill', buttonColor: '#364BD7', buttonTextColor: '#FFFFFF', buttonBorderColor: '#364BD7', buttonShape: 'rounded-lg',
      fontFamily: 'geist', titleFontFamily: 'outfit', headerLayout: 'banner', profileLayout: 'centered',
      avatarShape: 'rounded', avatarSize: 'small', contentWidth: 'compact', textSize: 'medium', density: 'comfortable', socialIconColor: '#364BD7',
    }),
    starterBlocks: [
      starterBlock('introduction', 'header_text', 'A new idea, ready for the world'),
      starterBlock('primary-action', 'link', 'Take a closer look', 'Meet the project and find your next step.', { isSpotlight: true }),
      starterBlock('updates', 'lead_capture', 'Be part of what comes next', 'Get news about this project by email.'),
      starterBlock('story', 'link', 'The story behind the idea'),
    ],
    quickStartFields: [
      { key: 'primary-action', label: 'Your product or project link', hint: 'Leave this empty to use email updates as your main action.' },
      { key: 'pitch', blockKey: 'introduction', property: 'subtitle', type: 'text', label: 'Your idea in one sentence' },
      { key: 'story', label: 'More about your project', optional: true },
    ],
  },
];
