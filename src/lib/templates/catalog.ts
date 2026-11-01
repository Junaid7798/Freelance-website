export type { TemplateId } from './identifiers';
type TemplateId = import('./identifiers').TemplateId;
export type TemplateCategory = 'creators' | 'artists' | 'businesses';
export type TemplateProfession = 'designer' | 'creator' | 'writer' | 'photographer' | 'musician' | 'filmmaker'
  | 'business' | 'seller' | 'educator' | 'podcaster' | 'events' | 'community' | 'career';
export type TemplateStyle = 'minimal' | 'editorial' | 'graphic' | 'warm' | 'dark' | 'colorful';

export const TEMPLATE_PROFESSIONS: readonly { id: TemplateProfession; label: string }[] = [
  { id: 'designer', label: 'Design' }, { id: 'creator', label: 'Creators' }, { id: 'writer', label: 'Writing' },
  { id: 'photographer', label: 'Photography' }, { id: 'musician', label: 'Music' }, { id: 'filmmaker', label: 'Film & video' },
  { id: 'business', label: 'Business' }, { id: 'seller', label: 'Shops & products' }, { id: 'educator', label: 'Education' },
  { id: 'podcaster', label: 'Podcasts' }, { id: 'events', label: 'Events' }, { id: 'community', label: 'Community' }, { id: 'career', label: 'Careers' },
];
export const TEMPLATE_STYLES: readonly { id: TemplateStyle; label: string }[] = [
  { id: 'minimal', label: 'Minimal' }, { id: 'editorial', label: 'Editorial' }, { id: 'graphic', label: 'Graphic' },
  { id: 'warm', label: 'Warm' }, { id: 'dark', label: 'Dark' }, { id: 'colorful', label: 'Colorful' },
];

export interface TemplateMetadata {
  id: TemplateId;
  name: string;
  category: TemplateCategory;
  purpose: string;
  description: string;
  color: string;
  thumbnail: `/templates/${TemplateId}.webp`;
  professions: readonly TemplateProfession[];
  styles: readonly TemplateStyle[];
  featured: boolean;
}

export const TEMPLATES: readonly TemplateMetadata[] = [
  { id: 'canvas', name: 'Canvas', category: 'creators', purpose: 'A portfolio with a point of view',
    description: 'Graphic project tiles, a strong featured work, and a considered studio introduction.', color: '#304DD4', thumbnail: '/templates/canvas.webp', professions: ['designer', 'creator'], styles: ['graphic', 'warm'], featured: true },
  { id: 'persona', name: 'Persona', category: 'creators', purpose: 'A home for all your sides',
    description: 'A portrait-led introduction, a featured story, and a few carefully chosen destinations.', color: '#803D29', thumbnail: '/templates/persona.webp', professions: ['creator'], styles: ['warm', 'editorial'], featured: true },
  { id: 'journal', name: 'Journal', category: 'creators', purpose: 'Room for your words',
    description: 'Literary typography, a featured essay, and a considered reading list.', color: '#773E36', thumbnail: '/templates/journal.webp', professions: ['writer'], styles: ['editorial', 'warm'], featured: true },
  { id: 'frame', name: 'Frame', category: 'artists', purpose: 'Let the photographs speak',
    description: 'A cinematic cover and image-led projects, with room for the photographs to speak.', color: '#D2C4A8', thumbnail: '/templates/frame.webp', professions: ['photographer', 'designer'], styles: ['editorial', 'minimal', 'dark'], featured: true },
  { id: 'sound', name: 'Sound', category: 'artists', purpose: 'Your next release starts here',
    description: 'A record-sleeve introduction to releases, live sessions, and upcoming shows.', color: '#B4C8FF', thumbnail: '/templates/sound.webp', professions: ['musician'], styles: ['dark', 'graphic'], featured: true },
  { id: 'motion', name: 'Motion', category: 'artists', purpose: 'A screen for your stories',
    description: 'A cinematic introduction, featured video, and the stories behind the films.', color: '#E6BD7B', thumbnail: '/templates/motion.webp', professions: ['filmmaker', 'creator'], styles: ['dark', 'graphic'], featured: true },
  { id: 'corner', name: 'Corner', category: 'businesses', purpose: 'A welcome before the visit',
    description: 'A neighborhood welcome with your menu, opening hours, and directions close at hand.', color: '#4C643C', thumbnail: '/templates/corner.webp', professions: ['business'], styles: ['warm'], featured: true },
  { id: 'practice', name: 'Practice', category: 'businesses', purpose: 'Make the next step simple',
    description: 'A personal introduction, clear services, and a confident next step for enquiries.', color: '#3C6651', thumbnail: '/templates/practice.webp', professions: ['business'], styles: ['minimal', 'editorial'], featured: true },
  { id: 'market', name: 'Market', category: 'businesses', purpose: 'A considered storefront', description: 'Image-led products, considered prices, and direct links to your existing shop.', color: '#C34722', thumbnail: '/templates/market.webp', professions: ['seller', 'designer'], styles: ['graphic', 'warm'], featured: false },
  { id: 'shelf', name: 'Shelf', category: 'businesses', purpose: 'A compact shop for good finds', description: 'Small product rows with optional images and links to your existing checkout.', color: '#3159D8', thumbnail: '/templates/shelf.webp', professions: ['seller', 'designer'], styles: ['minimal', 'graphic'], featured: false },
  { id: 'ledger', name: 'Ledger', category: 'businesses', purpose: 'A considered product list', description: 'An editorial shop list with clear prices and direct destinations.', color: '#8D3A2D', thumbnail: '/templates/ledger.webp', professions: ['seller', 'business'], styles: ['editorial', 'warm'], featured: false },
  { id: 'relay', name: 'Relay', category: 'creators', purpose: 'The next episode starts here', description: 'An expressive broadcast page for the latest episode, listening links, and the archive.', color: '#AA4C35', thumbnail: '/templates/relay.webp', professions: ['podcaster', 'creator'], styles: ['warm', 'editorial'], featured: false },
  { id: 'gather', name: 'Gather', category: 'businesses', purpose: 'Bring people into the room', description: 'Poster-inspired event type with the date, RSVP, agenda, and directions in order.', color: '#5E3B88', thumbnail: '/templates/gather.webp', professions: ['events', 'community'], styles: ['colorful', 'graphic'], featured: false },
  { id: 'learn', name: 'Learn', category: 'creators', purpose: 'Give your knowledge a home', description: 'A calm course introduction with lessons, a preview, and a clear enrollment action.', color: '#596E3B', thumbnail: '/templates/learn.webp', professions: ['educator', 'creator'], styles: ['warm', 'editorial'], featured: false },
  { id: 'index', name: 'Index', category: 'creators', purpose: 'Useful things, well organized', description: 'Precise directory type and compact groups for resources worth keeping.', color: '#365EC2', thumbnail: '/templates/index.webp', professions: ['creator', 'educator'], styles: ['minimal', 'graphic'], featured: false },
  { id: 'press', name: 'Press', category: 'artists', purpose: 'A media kit that opens doors', description: 'An editorial masthead, artist biography, press assets, and selected coverage.', color: '#AF3E34', thumbnail: '/templates/press.webp', professions: ['musician', 'writer', 'creator'], styles: ['editorial', 'graphic'], featured: false },
  { id: 'table', name: 'Table', category: 'businesses', purpose: 'Your menu, before the visit', description: 'An intimate restaurant welcome, seasonal menu, and a clear reservation action.', color: '#7A2931', thumbnail: '/templates/table.webp', professions: ['business', 'seller'], styles: ['editorial', 'warm'], featured: false },
  { id: 'club', name: 'Club', category: 'creators', purpose: 'A place for your people', description: 'An expressive community welcome with joining, meeting, and keeping in touch made easy.', color: '#3C6757', thumbnail: '/templates/club.webp', professions: ['community', 'events'], styles: ['colorful', 'graphic'], featured: false },
  { id: 'resume', name: 'Resume', category: 'creators', purpose: 'Your next chapter, clearly told', description: 'A restrained professional introduction, useful experience, and proof of your work.', color: '#3D6173', thumbnail: '/templates/resume.webp', professions: ['career', 'designer'], styles: ['minimal', 'editorial'], featured: false },
  { id: 'launch', name: 'Launch', category: 'businesses', purpose: 'One idea. One next step.', description: 'A focused product showcase with a confident introduction and one primary action.', color: '#364BD7', thumbnail: '/templates/launch.webp', professions: ['business', 'seller', 'creator'], styles: ['graphic', 'minimal'], featured: false },
];

export const FEATURED_TEMPLATES: readonly TemplateMetadata[] = TEMPLATES.filter(template => template.featured);

export interface TemplateFilters {
  profession?: TemplateProfession | 'all';
  style?: TemplateStyle | 'all';
  search?: string;
  featuredOnly?: boolean;
}

export function filterTemplates(filters: TemplateFilters = {}): TemplateMetadata[] {
  const search = filters.search?.trim().toLocaleLowerCase() || '';
  return TEMPLATES.filter(template => (!filters.featuredOnly || template.featured)
    && (!filters.profession || filters.profession === 'all' || template.professions.includes(filters.profession))
    && (!filters.style || filters.style === 'all' || template.styles.includes(filters.style))
    && (!search || `${template.name} ${template.purpose} ${template.description} ${template.professions.join(' ')} ${template.styles.join(' ')}`.toLocaleLowerCase().includes(search)));
}

export function getTemplateMetadata(value: unknown): TemplateMetadata | undefined {
  return TEMPLATES.find(template => template.id === value);
}

/** Choices the landing editor passes on: the ids of Quick style's colours and type pairs. Studio checks them against that template's own list. */
export interface StudioStyleChoice { palette?: string; font?: string }

export function templateStudioHref(id: TemplateId, style: StudioStyleChoice = {}): string {
  if (!getTemplateMetadata(id)) throw new Error('Choose one of the available templates.');
  const carried = (['palette', 'font'] as const).filter(key => style[key] && style[key] !== 'template').map(key => `&${key}=${encodeURIComponent(style[key] as string)}`).join('');
  return `/studio?new=1&template=${id}${carried}`;
}

export type TemplateGroupId = 'creators' | 'portfolio' | 'music' | 'visual' | 'business' | 'shop' | 'community';

/** The few plain categories the template library filters by; every profession belongs to exactly one. */
export const TEMPLATE_GROUPS: readonly { id: TemplateGroupId; label: string; professions: readonly TemplateProfession[] }[] = [
  { id: 'creators', label: 'Creators', professions: ['creator'] },
  { id: 'portfolio', label: 'Portfolio', professions: ['designer', 'writer', 'career'] },
  { id: 'music', label: 'Music & audio', professions: ['musician', 'podcaster'] },
  { id: 'visual', label: 'Photo & film', professions: ['photographer', 'filmmaker'] },
  { id: 'business', label: 'Business', professions: ['business'] },
  { id: 'shop', label: 'Shop', professions: ['seller'] },
  { id: 'community', label: 'Community & learning', professions: ['events', 'community', 'educator'] },
];

export function templateGroupIds(template: TemplateMetadata): TemplateGroupId[] {
  return TEMPLATE_GROUPS.filter(group => group.professions.some(profession => template.professions.includes(profession))).map(group => group.id);
}
