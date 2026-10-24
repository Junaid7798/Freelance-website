import type { FontId } from '../types';
import type { TemplateId } from './catalog';

export type PaletteRecipe = readonly [name: string, background: string, ink: string, muted: string, accent: string, button: string, buttonInk: string];
export type FontRecipe = readonly [name: string, heading: FontId, body: FontId];

export const PALETTE_RECIPES: Record<TemplateId, readonly [PaletteRecipe, PaletteRecipe]> = {
  canvas: [
    ['Gallery white', '#F7F6F1', '#242622', '#64685E', '#3C593A', '#E8EDDD', '#242622'],
    ['Electric violet', '#EEE9FF', '#2F2053', '#66557E', '#653DD1', '#DCD0FF', '#2F2053'],
  ],
  persona: [
    ['Olive & linen', '#F0F1E7', '#323D2C', '#626D56', '#506B37', '#DDE4CD', '#323D2C'],
    ['Rose studio', '#F9E9E6', '#4C2931', '#7F5260', '#A13D5B', '#EED0D2', '#4C2931'],
  ],
  journal: [
    ['Ink on blue', '#EAF0F4', '#243B4C', '#587080', '#2B617E', '#D8E5ED', '#243B4C'],
    ['Bookshop green', '#EDEEDC', '#353D29', '#606A4E', '#52673B', '#DCE0C8', '#353D29'],
  ],
  frame: [
    ['Gallery chalk', '#F1EEE6', '#292B28', '#666960', '#655B3D', '#E3E0D6', '#292B28'],
    ['Forest negative', '#172B25', '#F1F2E4', '#B4C7B8', '#C5D6A1', '#294338', '#F1F2E4'],
  ],
  sound: [
    ['Acid frequency', '#191D18', '#EFF5DF', '#B8C5A8', '#D5EF73', '#303C25', '#EFF5DF'],
    ['Analog warmth', '#2C1D2A', '#FFF0E7', '#D5B5C0', '#FFB18A', '#4D2D42', '#FFF0E7'],
  ],
  motion: [
    ['Director’s cut', '#161B21', '#F4F0E8', '#AFBBC6', '#E8B77B', '#29333F', '#F4F0E8'],
    ['Silver screen', '#ECEDEB', '#303936', '#5D6A62', '#3C6559', '#DCE2DB', '#303936'],
  ],
  corner: [
    ['Morning oat', '#F5ECDD', '#493626', '#7B644D', '#835339', '#EAD8BF', '#493626'],
    ['Blue hour', '#E9EFF3', '#283F50', '#586F7F', '#346A8A', '#D2E1EC', '#283F50'],
  ],
  practice: [
    ['Quiet plum', '#F1EAF1', '#47334A', '#76617A', '#77517E', '#DDCDDF', '#47334A'],
    ['Sandstone', '#F4EEE1', '#443C2A', '#6F654F', '#7D6637', '#E7DBC1', '#443C2A'],
  ],
  market: [
    ['Fresh citrus', '#F6F5DC', '#393E20', '#656B41', '#657D20', '#E2E8BB', '#393E20'],
    ['Candy counter', '#FAEAF0', '#573146', '#865E75', '#AB376B', '#F0CFDF', '#573146'],
  ],
  relay: [
    ['Midnight radio', '#192439', '#EEF2FF', '#B1C0DB', '#A9C2FF', '#2E3E5C', '#EEF2FF'],
    ['Signal coral', '#F6E8DA', '#51392D', '#795C4C', '#A44B30', '#EBD0B8', '#51392D'],
  ],
  gather: [
    ['Golden ticket', '#F5ECCB', '#433719', '#786738', '#866A1D', '#E7D698', '#433719'],
    ['After hours', '#30203D', '#F8EDFF', '#CDB3DD', '#E4B0FF', '#50335F', '#F8EDFF'],
  ],
  learn: [
    ['Library blue', '#E7F0F2', '#254449', '#4C6D71', '#2F6D76', '#CDDFE2', '#254449'],
    ['Workshop clay', '#F4E7DA', '#4E3627', '#80624E', '#8B5738', '#E7CFB5', '#4E3627'],
  ],
  index: [
    ['Terminal green', '#E9F1E8', '#283D2A', '#526B54', '#357341', '#D3E4D0', '#283D2A'],
    ['Reference orange', '#FFF0E2', '#4D3826', '#7E644B', '#A4511D', '#F1DCC2', '#4D3826'],
  ],
  press: [
    ['Newspaper blue', '#E8EDF6', '#283853', '#556684', '#3B5F9B', '#D5DFEE', '#283853'],
    ['Museum ochre', '#F2EAD7', '#493E26', '#706344', '#8B6C25', '#E5D5B1', '#493E26'],
  ],
  table: [
    ['Olive kitchen', '#F0EEDC', '#374027', '#616949', '#576B32', '#E0E2C6', '#374027'],
    ['Evening service', '#292323', '#F6EAD9', '#C6B3A4', '#E7B280', '#443332', '#F6EAD9'],
  ],
  club: [
    ['Court green', '#EAF0D8', '#344025', '#5D6B42', '#57792C', '#D8E6AE', '#344025'],
    ['Playful coral', '#FFE7DF', '#59392F', '#825A4E', '#B44C31', '#F5C9B9', '#59392F'],
  ],
  resume: [
    ['Graphite', '#EEEFEF', '#30373A', '#5E696E', '#435D68', '#DCE1E2', '#30373A'],
    ['Warm folio', '#F6EEDF', '#463F32', '#706553', '#7B6037', '#E8DAC2', '#463F32'],
  ],
  launch: [
    ['Fresh start', '#E7F3E8', '#294331', '#506E58', '#307448', '#CDE8D0', '#294331'],
    ['Apricot idea', '#FFF0DE', '#543A24', '#86694C', '#AD6220', '#F5DCB7', '#543A24'],
  ],
};

export const FONT_RECIPES: Record<TemplateId, readonly [FontRecipe, FontRecipe]> = {
  canvas: [['Studio grotesk', 'outfit', 'geist'], ['Character study', 'dm-serif', 'inter']],
  persona: [['Personal journal', 'playfair', 'outfit'], ['Easygoing', 'outfit', 'inter']],
  journal: [['Literary notes', 'dm-serif', 'crimson'], ['Modern essay', 'space-grotesk', 'inter']],
  frame: [['Photographic', 'playfair', 'inter'], ['Quiet modern', 'space-grotesk', 'geist']],
  sound: [['Club type', 'outfit', 'geist'], ['Analog sleeve', 'dm-serif', 'inter']],
  motion: [['Opening titles', 'space-grotesk', 'inter'], ['Art-house', 'playfair', 'geist']],
  corner: [['Neighborhood', 'playfair', 'inter'], ['Everyday welcome', 'outfit', 'geist']],
  practice: [['Considered', 'dm-serif', 'inter'], ['Clear & direct', 'space-grotesk', 'geist']],
  market: [['Shop window', 'outfit', 'inter'], ['Artisan label', 'dm-serif', 'geist']],
  relay: [['On air', 'space-grotesk', 'inter'], ['Conversation', 'playfair', 'outfit']],
  gather: [['Poster type', 'outfit', 'geist'], ['Invitation', 'dm-serif', 'inter']],
  learn: [['Open notebook', 'dm-serif', 'outfit'], ['Clear lessons', 'space-grotesk', 'inter']],
  index: [['Modern directory', 'space-grotesk', 'geist'], ['Human reference', 'outfit', 'inter']],
  press: [['Cover story', 'dm-serif', 'inter'], ['Culture desk', 'space-grotesk', 'geist']],
  table: [['Bistro menu', 'playfair', 'inter'], ['Modern kitchen', 'outfit', 'geist']],
  club: [['Common ground', 'space-grotesk', 'inter'], ['Sunday social', 'dm-serif', 'outfit']],
  resume: [['Professional clarity', 'space-grotesk', 'inter'], ['Personal statement', 'dm-serif', 'geist']],
  launch: [['Bold introduction', 'space-grotesk', 'inter'], ['Independent launch', 'dm-serif', 'geist']],
};
