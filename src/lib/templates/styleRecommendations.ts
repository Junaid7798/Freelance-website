import type { FontId } from '../types';
import type { TemplateId } from './catalog';

export type PaletteRecipe = readonly [name: string, background: string, ink: string, muted: string, accent: string, button: string, buttonInk: string];
export type FontRecipe = readonly [name: string, heading: FontId, body: FontId];

export const PALETTE_RECIPES: Record<TemplateId, readonly [PaletteRecipe, PaletteRecipe]> = {
  shelf: [['Plum stock', '#F4EEF5', '#332137', '#645169', '#793D87', '#EAE0EE', '#332137'], ['Forest shelf', '#F6F1E7', '#1F3D32', '#3E5348', '#2F6B4F', '#EDE6D6', '#1F3D32']],
  ledger: [['Olive ledger', '#F2F1E3', '#30351E', '#5A6044', '#4B632E', '#E6E7D2', '#30351E'], ['Cool ledger', '#F3F6F6', '#1E4D4A', '#3E5553', '#1E6B66', '#F3F6F6', '#1E4D4A']],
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
    ['Analogue warmth', '#2C1D2A', '#FFF0E7', '#D5B5C0', '#FFB18A', '#4D2D42', '#FFF0E7'],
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
  shelf: [['Calm shop', 'outfit', 'inter'], ['Quiet serif', 'fraunces', 'geist']],
  ledger: [['Reference serif', 'crimson', 'outfit'], ['Bookshop list', 'playfair', 'inter']],
  canvas: [['Studio grotesk', 'outfit', 'geist'], ['Character study', 'dm-serif', 'inter']],
  persona: [['Personal journal', 'playfair', 'outfit'], ['Easygoing', 'outfit', 'inter']],
  journal: [['Literary notes', 'dm-serif', 'crimson'], ['Modern essay', 'space-grotesk', 'inter']],
  frame: [['Photographic', 'playfair', 'inter'], ['Quiet modern', 'space-grotesk', 'geist']],
  sound: [['Club type', 'outfit', 'geist'], ['Analogue sleeve', 'dm-serif', 'inter']],
  motion: [['Opening titles', 'space-grotesk', 'inter'], ['Art-house', 'playfair', 'geist']],
  corner: [['Neighbourhood', 'playfair', 'inter'], ['Everyday welcome', 'outfit', 'geist']],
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

/** Curated choices for the opt-in compositions. Legacy pages keep the recipes above. */
export const COMPOSITION_PALETTE_RECIPES: Partial<Record<TemplateId, readonly [PaletteRecipe, PaletteRecipe]>> = {
  canvas: [
    ['Gallery white', '#FFFFFF', '#111111', '#555555', '#C93A14', '#111111', '#FFFFFF'],
    ['Night studio', '#111318', '#F2EFE6', '#B7B5AC', '#F2C230', '#F2C230', '#111318'],
  ],
  learn: [
    ['Warm lamplight', '#F5EFE0', '#33261A', '#6A5846', '#2F6B4F', '#33261A', '#F5EFE0'],
    ['Evening class', '#1B2B3A', '#EEF3F7', '#B2C2CF', '#F0B35A', '#F0B35A', '#1B2B3A'],
  ],
  index: [
    ['Field notes', '#EEF1EC', '#14201A', '#4F5F55', '#0F7A4A', '#14201A', '#EEF1EC'],
    ['Dark reference', '#14161A', '#ECEEF2', '#A5ABB6', '#9FB4FF', '#9FB4FF', '#14161A'],
  ],
  press: [
    ['Wire blue', '#E7ECF3', '#0F1A2E', '#4C5A70', '#1F4FBF', '#0F1A2E', '#E7ECF3'],
    ['Black & white', '#FFFFFF', '#0A0A0A', '#555555', '#C0111F', '#0A0A0A', '#FFFFFF'],
  ],
  motion: [
    ['Silver screen', '#E6E8E4', '#1B2220', '#56615C', '#2E6B5B', '#1B2220', '#E6E8E4'],
    ['Red curtain', '#1A0F12', '#F6E9E4', '#C4AAA3', '#E4574A', '#E4574A', '#1A0F12'],
  ],
  relay: [
    ['Studio daylight', '#F3EDE0', '#1B2566', '#4D5488', '#C0391F', '#1B2566', '#F3EDE0'],
    ['After dark', '#17141F', '#F4EEF8', '#BDB3CC', '#7FE3C2', '#7FE3C2', '#17141F'],
  ],
  corner: [
    ['Morning oat', '#F5EBDA', '#4A3322', '#7A6049', '#8A4A2A', '#4A3322', '#F5EBDA'],
    ['Blue hour', '#E3ECF1', '#1F3A4D', '#4A6579', '#2E6A8F', '#1F3A4D', '#E3ECF1'],
  ],
  launch: [
    ['Apricot idea', '#FFF1DF', '#3A2412', '#7A5A3F', '#B04C0C', '#3A2412', '#FFF1DF'],
    ['Night launch', '#0E1220', '#EEF1FA', '#A9B2CC', '#8FA8FF', '#8FA8FF', '#0E1220'],
  ],
  club: [
    ['Sunny day', '#FBEFB5', '#2B2410', '#665A25', '#B8400C', '#B8400C', '#FFFFFF'],
    ['Berry social', '#F7DDEB', '#3B1530', '#744463', '#A21E6A', '#A21E6A', '#FFFFFF'],
  ],
  practice: [
    ['Sandstone', '#F2ECDD', '#3A3322', '#6C6249', '#8A5A1E', '#3A3322', '#F2ECDD'],
    ['Evening consult', '#1F1B27', '#F1ECF7', '#BDB4CB', '#D2A8F0', '#D2A8F0', '#1F1B27'],
  ],
};

export const COMPOSITION_FONT_RECIPES: Partial<Record<TemplateId, readonly [FontRecipe, FontRecipe]>> = {
  canvas: [['Plain grotesk', 'outfit', 'geist'], ['Editorial display', 'playfair', 'inter']],
  learn: [['Open notebook', 'dm-serif', 'outfit'], ['Clear lessons', 'space-grotesk', 'inter']],
  index: [['Modern reference', 'space-grotesk', 'geist'], ['Quiet serif', 'crimson', 'inter']],
  press: [['Culture desk', 'dm-serif', 'inter'], ['Modern magazine', 'space-grotesk', 'crimson']],
  motion: [['Art-house', 'instrument-serif', 'geist'], ['Opening titles', 'space-grotesk', 'inter']],
  relay: [['Soft broadcast', 'fraunces', 'inter'], ['Late-night radio', 'big-shoulders', 'geist']],
  corner: [['Chalkboard', 'dm-serif', 'outfit'], ['Plain welcome', 'outfit', 'inter']],
  launch: [['Editorial launch', 'instrument-serif', 'inter'], ['Product label', 'space-grotesk', 'geist']],
  club: [['Playbill', 'big-shoulders', 'outfit'], ['Community news', 'fraunces', 'outfit']],
  practice: [['Quiet authority', 'fraunces', 'inter'], ['Direct advice', 'space-grotesk', 'geist']],
};
