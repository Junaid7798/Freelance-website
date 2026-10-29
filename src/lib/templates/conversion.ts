import type { BlockStyle, CreatorAppearance } from '../creatorAppearanceTypes';
import type { CanvasElement, CreatorCanvas } from '../creatorCanvasTypes';
import type { CreatorProfile, LayoutSection, PageLayout, ProfileBlock } from '../types';
import { validatePageLayout } from '../validation/pageLayout';
import { validateProfile } from '../validation/profile';
import { TEMPLATES, type TemplateId } from './catalog';
import { restyleWithTemplate } from './model';

/**
 * Template conversion: turns a template's look into ordinary, editable sections, theme and block styling, and says honestly how much of the
 * template survived. Everything here is pure. A recipe proposes a profile and a fidelity report; nothing is applied or saved by this module.
 *
 * A template is only convertible when its identity can be represented with the shared editable vocabulary. Any feature that is central to
 * a template's identity and cannot be represented makes the template unavailable instead of flattening it.
 */
export type FidelityStatus = 'exact' | 'approximated' | 'missing';
export interface FidelityItem {
  feature: string;
  status: FidelityStatus;
  note: string;
  /** A missing central feature makes the template unavailable for this page. */
  central?: boolean;
}
export interface FidelityReport { items: FidelityItem[]; exact: number; approximated: number; missing: number; }

/** "use": replace sections, arrangement, styling and look. "keep": apply only the look and styling onto the creator's own sections. */
export type ConversionChoice = 'use' | 'keep';

export interface ConversionCapabilities {
  /** Layout and product presentation can be saved (LAYOUT_COMMERCE_WRITES_ENABLED and a compatible writer). */
  layoutWrites: boolean;
  /** Version 2 layouts, which carry block styling, can be saved (BUILDER_LAYOUT_WRITES_ENABLED and a compatible writer). */
  builderLayout: boolean;
}

export type ConversionResult =
  | { ok: true; templateId: TemplateId; name: string; choice: ConversionChoice; profile: CreatorProfile; fidelity: FidelityReport;
    layoutVersion: 1 | 2; stylingApplied: boolean; sections: number; reassigned: number }
  | { ok: false; reason: string };

interface Proposal { profile: CreatorProfile; items: FidelityItem[]; }
type Refusal = { reason: string };
export type ConversionRecipe = (profile: CreatorProfile, choice: ConversionChoice, capabilities: ConversionCapabilities) => Proposal | Refusal;

export type TemplateConversion =
  | { id: TemplateId; status: 'convertible'; recipe: ConversionRecipe }
  | { id: TemplateId; status: 'unavailable'; reason: string };

const unavailable = (id: TemplateId, reason: string): TemplateConversion => ({ id, status: 'unavailable', reason });

const PAUSED = 'Layout changes are paused on this server, so a converted layout could not be saved.';
const FREEFORM_UNSAVABLE = 'This page uses freeform placement, which cannot be saved on this server right now, so it cannot be converted.';

/** Why a page cannot take any conversion right now, or null. The Studio hides the entry when this is not null. */
export function conversionBlockedReason(profile: CreatorProfile, capabilities: ConversionCapabilities): string | null {
  if (!capabilities.layoutWrites) return PAUSED;
  if (profile.pageLayout?.version === 2 && !capabilities.builderLayout) return FREEFORM_UNSAVABLE;
  return null;
}

export function canConvertProfile(profile: CreatorProfile, capabilities: ConversionCapabilities): boolean {
  return conversionBlockedReason(profile, capabilities) === null;
}

export function resolveFidelity(items: readonly FidelityItem[]): FidelityReport {
  return {
    items: [...items],
    exact: items.filter(item => item.status === 'exact').length,
    approximated: items.filter(item => item.status === 'approximated').length,
    missing: items.filter(item => item.status === 'missing').length,
  };
}

/** A missing central feature means the template cannot be represented faithfully, so nothing is proposed. */
export function centralLoss(name: string, items: readonly FidelityItem[]): string | null {
  const central = items.find(item => item.status === 'missing' && item.central);
  return central ? `${name} cannot be converted faithfully: ${central.note}` : null;
}

/* ------------------------------------------------------------------ shared building blocks */

const isProduct = (block: ProfileBlock): boolean => block.metadata?.product !== undefined;
const MAX_SECTIONS = 12;

type Role = 'products' | 'more';
interface Run { role: Role; ids: string[]; }

/** A heading introduces what follows it, so it joins the next block's group. Block order is never changed: groups are contiguous runs. */
export function groupRuns(blocks: readonly ProfileBlock[]): Run[] {
  const roles: Role[] = new Array(blocks.length);
  let upcoming: Role = 'more';
  for (let index = blocks.length - 1; index >= 0; index--) {
    const block = blocks[index];
    if (block.type !== 'header_text') upcoming = isProduct(block) ? 'products' : 'more';
    roles[index] = block.type === 'header_text' ? upcoming : isProduct(block) ? 'products' : 'more';
  }
  const runs: Run[] = [];
  blocks.forEach((block, index) => {
    const last = runs.at(-1);
    if (last?.role === roles[index]) last.ids.push(block.id);
    else runs.push({ role: roles[index], ids: [block.id] });
  });
  return runs;
}

interface SectionRecipe { name: string; settings: Omit<LayoutSection, 'id' | 'name'>; }
const SECTION_BASE: Omit<LayoutSection, 'id' | 'name'> = {
  arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content',
};

interface ShopSpec {
  id: 'shelf' | 'ledger';
  name: string;
  products: SectionRecipe;
  more: SectionRecipe;
  productStyle: BlockStyle;
  productView: 'compact' | 'price-list';
  /** Template-specific statements. The shared ones (colours, product view, structure, disclosures) are generated for every shop recipe. */
  features: (context: ShopContext) => FidelityItem[];
}
interface ShopContext { stylingApplied: boolean; hasProducts: boolean; }

function sectionsFor(spec: ShopSpec, runs: Run[], collapsed: boolean): { sections: LayoutSection[]; assignment: Map<string, string> } {
  const effective: Run[] = collapsed
    ? [{ role: runs.some(run => run.role === 'products') ? 'products' : 'more', ids: runs.flatMap(run => run.ids) }]
    : runs.length ? runs : [{ role: 'more', ids: [] }];
  const assignment = new Map<string, string>();
  const sections = effective.map((run, index): LayoutSection => {
    const recipe = run.role === 'products' ? spec.products : spec.more;
    const id = `${spec.id}-${run.role}-${index + 1}`;
    run.ids.forEach(blockId => assignment.set(blockId, id));
    return { id, name: recipe.name, ...recipe.settings };
  });
  return { sections, assignment };
}

function rebuildCanvas(old: CreatorCanvas | undefined, blocks: readonly ProfileBlock[], sections: readonly LayoutSection[]): CreatorCanvas {
  if (!old) return { version: 1, sections: [] };
  const placed = new Map<string, CanvasElement>();
  for (const section of old.sections) for (const element of section.elements) if (!placed.has(element.blockId)) placed.set(element.blockId, element);
  const grouped = new Map<string, CanvasElement[]>();
  for (const block of blocks) {
    const element = placed.get(block.id);
    const sectionId = block.metadata?.section;
    if (!element || !sectionId) continue;
    grouped.set(sectionId, [...(grouped.get(sectionId) ?? []), structuredClone(element)]);
  }
  return { version: 1, sections: sections.filter(section => grouped.has(section.id)).map(section => ({ sectionId: section.id, elements: grouped.get(section.id)! })) };
}

const styleCount = (appearance: CreatorAppearance | undefined): number => appearance
  ? appearance.blocks.filter(entry => Object.keys(entry.style).length).length + appearance.sections.filter(entry => Object.keys(entry.style).length).length : 0;

function placedCount(layout: PageLayout | undefined): number {
  return layout?.version === 2 ? layout.canvas.sections.reduce((total, section) => total + section.elements.length, 0) : 0;
}

function themed(profile: CreatorProfile, id: TemplateId): CreatorProfile {
  const restyled = restyleWithTemplate(id, profile);
  const { reduceEffects } = profile.themeConfig;
  return reduceEffects === undefined ? restyled : { ...restyled, themeConfig: { ...restyled.themeConfig, reduceEffects } };
}

interface Built { profile: CreatorProfile; context: ShopContext; sections: number; collapsed: boolean; replacedStyles: number; replacedPlaced: number; keptOwn: number; }

function buildShop(spec: ShopSpec, source: CreatorProfile, choice: ConversionChoice, version: 1 | 2, runs: Run[]): Built {
  const base = themed(source, spec.id);
  const oldLayout = validatePageLayout(source.pageLayout);
  const oldAppearance = oldLayout?.version === 2 ? oldLayout.appearance : undefined;
  const products = source.blocks.filter(isProduct);
  const collapsed = choice === 'use' && runs.length > MAX_SECTIONS;
  let blocks = source.blocks;
  let sections: LayoutSection[];
  let enabled = true;
  if (choice === 'use') {
    const built = sectionsFor(spec, runs, collapsed);
    sections = built.sections;
    blocks = source.blocks.map(block => ({ ...block, metadata: { ...block.metadata, section: built.assignment.get(block.id)! } }));
  } else {
    sections = oldLayout!.sections;
    enabled = oldLayout!.enabled;
  }

  let stylingApplied = false;
  let keptOwn = 0;
  let styledProducts = 0;
  let layout: PageLayout;
  if (version === 1) layout = { version: 1, enabled, sections };
  else {
    const existing = choice === 'keep' ? oldAppearance : undefined;
    const entries = [...(existing?.blocks ?? [])];
    for (const block of products) {
      const index = entries.findIndex(entry => entry.blockId === block.id);
      if (index >= 0) {
        // The creator's own choices win over the template's.
        if (Object.keys(entries[index].style).length) keptOwn++;
        entries[index] = { blockId: block.id, style: { ...spec.productStyle, ...entries[index].style } };
        styledProducts++;
      } else {
        entries.push({ blockId: block.id, style: { ...spec.productStyle } });
        styledProducts++;
      }
    }
    const carried = { sections: existing?.sections ?? [], header: existing?.header, presets: oldAppearance?.presets ?? [] };
    const appearance: CreatorAppearance | undefined = entries.length || carried.sections.length || carried.header || carried.presets.length
      ? { version: 1, blocks: entries, sections: carried.sections, ...(carried.header ? { header: carried.header } : {}), presets: carried.presets } : undefined;
    const canvas = choice === 'keep' && oldLayout?.version === 2 ? oldLayout.canvas : rebuildCanvas(oldLayout?.version === 2 ? oldLayout.canvas : undefined, blocks, sections);
    layout = { version: 2, enabled, sections, canvas, ...(appearance ? { appearance } : {}) };
    stylingApplied = styledProducts > 0;
  }
  const profile: CreatorProfile = { ...base, blocks, pageLayout: layout };
  return {
    profile, sections: sections.length, collapsed,
    context: { stylingApplied, hasProducts: products.length > 0 },
    replacedStyles: choice === 'use' ? styleCount(oldAppearance) : 0,
    replacedPlaced: choice === 'use' ? placedCount(source.pageLayout) : 0,
    keptOwn,
  };
}

function shopRecipe(spec: ShopSpec): ConversionRecipe {
  return (source, choice, capabilities) => {
    const blocked = conversionBlockedReason(source, capabilities);
    if (blocked) return { reason: blocked };
    if (choice === 'keep' && (!source.pageLayout?.enabled || !validatePageLayout(source.pageLayout))) {
      return { reason: 'Keep my layout needs a custom layout that is switched on. Choose Use template layout to start from this template instead.' };
    }
    const runs = groupRuns(source.blocks);
    const sourceFreeform = source.pageLayout?.version === 2;
    const attempts: (1 | 2)[] = sourceFreeform ? [2] : capabilities.builderLayout ? [2, 1] : [1];
    let failure = 'This page could not be converted.';
    for (const version of attempts) {
      const built = buildShop(spec, source, choice, version, runs);
      try { validateProfile(built.profile); } catch (error) {
        failure = error instanceof Error ? error.message : failure;
        continue;
      }
      return { profile: built.profile, items: shopItems(spec, source, choice, version, capabilities, built) };
    }
    return { reason: `This page cannot be converted yet: ${failure}` };
  };
}

function shopItems(spec: ShopSpec, source: CreatorProfile, choice: ConversionChoice, version: 1 | 2, capabilities: ConversionCapabilities, built: Built): FidelityItem[] {
  const theme = built.profile.themeConfig;
  const items: FidelityItem[] = [];
  items.push({ feature: 'Colours and fonts', status: 'exact',
    note: `${spec.name}'s page colour, text colours, accent and both typefaces are applied. Your previous colours and fonts are replaced; Undo restores them.` });
  items.push(theme.productView === spec.productView
    ? { feature: spec.productView === 'compact' ? 'Compact product rows' : 'Price-list product rows', status: 'exact', central: true,
      note: spec.productView === 'compact' ? 'Products show as small rows with a thumbnail, title and price, using the same product card as the template.'
        : 'Products show as a title and price on one line with no pictures, using the same product card as the template.' }
    : { feature: 'Product view', status: 'missing', central: true, note: `${spec.name}'s product view could not be kept.` });
  items.push({ feature: 'Product details and disclosures', status: 'exact',
    note: 'Prices, destinations, affiliate and sponsored labels and the page disclosure are untouched and still shown.' });
  items.push(...spec.features(built.context));
  if (!capabilities.builderLayout || version === 1) {
    items.push({ feature: 'Fine card styling', status: 'missing',
      note: version === 1 && capabilities.builderLayout ? 'This page\'s layout could not carry block styling, so cards follow your button style from the template.'
        : 'Block styling cannot be saved on this server yet, so cards follow your button style from the template.' });
  }
  if (choice === 'use') {
    items.push(built.collapsed
      ? { feature: 'Sections', status: 'approximated', note: `Your content alternates between products and other blocks more than ${MAX_SECTIONS} times, so it stays in one section in its current order.` }
      : { feature: 'Sections', status: 'exact', note: `${built.sections} section${built.sections === 1 ? '' : 's'}: products and other content are grouped as they already appear, in the same order.` });
    if (built.replacedStyles) items.push({ feature: 'Your own block styling', status: 'missing', note: `Styling you set on ${plural(built.replacedStyles, 'item')} is replaced. Undo restores it.` });
    if (built.replacedPlaced) items.push({ feature: 'Freeform positions', status: 'approximated', note: `${built.replacedPlaced} placed block${built.replacedPlaced === 1 ? ' keeps' : 's keep'} ${built.replacedPlaced === 1 ? 'its' : 'their'} saved position, measured from the top of its new section. Check for overlaps.` });
  } else {
    const sections = source.pageLayout?.sections ?? [];
    const productIds = new Set(source.blocks.filter(isProduct).map(block => block.id));
    const multi = sections.filter(section => section.arrangement !== 'list' || section.columns !== 1)
      .some(section => source.blocks.some(block => productIds.has(block.id) && (block.metadata?.section ?? sections[0]?.id) === section.id));
    items.push(multi
      ? { feature: 'Sections', status: 'approximated', note: `Your sections stay exactly as you arranged them. ${spec.name} shows products in one column, but a section of yours uses a grid or carousel.` }
      : { feature: 'Sections', status: 'exact', note: `Your sections, their order and their settings are unchanged.${version === 2 && source.pageLayout?.version !== 2 ? ' Card styling needs the newer layout format, which your page now uses; nothing moves.' : ''}` });
    if (built.keptOwn) items.push({ feature: 'Your own product styling', status: 'approximated', note: `${built.keptOwn} product${built.keptOwn === 1 ? ' keeps' : 's keep'} the card styling you already chose.` });
  }
  return items;
}

/* ------------------------------------------------------------------ Shelf and Ledger */

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

function frameItem(context: ShopContext, applied: FidelityItem, fallback: FidelityItem): FidelityItem[] {
  if (!context.hasProducts) return [{ ...fallback, note: `${fallback.note} There are no products yet; this applies when you add them.` }];
  return [context.stylingApplied ? applied : fallback];
}

const SHELF: ShopSpec = {
  id: 'shelf', name: 'Shelf', productView: 'compact',
  products: { name: 'Products', settings: { ...SECTION_BASE, gap: 'tight' } },
  more: { name: 'More', settings: { ...SECTION_BASE } },
  productStyle: { surface: 'card', radius: 'm', borderWeight: 'hairline', titleFont: 'display', titleScale: 'm' },
  features: context => [
    ...frameItem(context,
      { feature: 'Product card frame', status: 'approximated', note: 'A white card with a thin outline, softly rounded corners and the template\'s display typeface for titles. Shelf\'s corners are slightly tighter.' },
      { feature: 'Product card frame', status: 'approximated', note: 'Cards use the template\'s outline button style and rounded corners from the theme.' }),
    { feature: 'Single column', status: 'exact', note: 'Sections list one item per row on every screen size.' },
    { feature: 'Row spacing', status: 'approximated', note: 'Product rows sit slightly closer together than in Shelf.' },
    { feature: 'Header', status: 'approximated', note: 'Shelf puts a small round photo and your handle on one line above a large name. The editable page uses the standard header with the same small round photo, left alignment and fonts, and does not match Shelf\'s name size.' },
    { feature: 'Page width', status: 'approximated', note: 'The editable page uses its own content width rather than Shelf\'s comfortable column.' },
  ],
};

const LEDGER: ShopSpec = {
  id: 'ledger', name: 'Ledger', productView: 'price-list',
  products: { name: 'Price list', settings: { ...SECTION_BASE, gap: 'tight' } },
  more: { name: 'More', settings: { ...SECTION_BASE } },
  productStyle: { surface: 'none', radius: 'none', borderWeight: 'none', shadow: 'none', titleFont: 'display', titleScale: 'xl' },
  features: context => [
    ...frameItem(context,
      { feature: 'Open rows', status: 'approximated', note: 'Product rows have no box, border or shadow, and titles use the template\'s serif typeface at a similar size.' },
      { feature: 'Open rows', status: 'missing', note: 'Without block styling, rows are drawn as outlined cards instead of open rows.' }),
    { feature: 'Rules between items', status: 'missing', note: 'Ledger draws a thin line under each row. Editable sections have no line between rows, so rows are separated by spacing instead.' },
    { feature: 'Header', status: 'approximated', note: 'Ledger\'s byline above a large serif name becomes the standard header with the same small round photo, left alignment and fonts. The rule below the header is not available yet.' },
    { feature: 'Single column', status: 'exact', note: 'Sections list one item per row on every screen size.' },
    { feature: 'Page width', status: 'approximated', note: 'The editable page uses its own content width rather than Ledger\'s comfortable column.' },
  ],
};

/* ------------------------------------------------------------------ registry */

const REASONS: Record<Exclude<TemplateId, 'shelf' | 'ledger'>, string> = {
  canvas: 'Canvas shows each project as a numbered tile on a framed image plate, with featured tiles spanning the row. Editable sections have no numbered, plated tile, so the page would lose its signature look.',
  persona: 'Persona opens with a portrait-led introduction and turns your first image or spotlight block into a featured story figure. Editable sections cannot change a block\'s shape by its position.',
  journal: 'Journal sets your links as a numbered reading list with essay images under a literary masthead. Editable sections have no numbered reading entries or masthead.',
  frame: 'Frame pairs a cinematic cover with captioned project figures. Editable sections cannot reproduce its figure and caption layout.',
  sound: 'Sound presents your first artwork as a record sleeve and sets later releases in release typography. Editable sections have no sleeve or release layout.',
  motion: 'Motion shows each project as a film still with a numbered credit line. Editable sections have no still-and-credit layout.',
  corner: 'Corner turns image links into postcards and other links into chips beside a neighborhood welcome. Editable sections have no postcard or chip cards.',
  practice: 'Practice turns each link into a service row with its own action and an optional wide image. Editable sections have no service rows.',
  market: 'Market shows products as image-led tiles in a paired grid, with the price and a buy or view action under each picture. Editable sections only have the shared product card, which would flatten Market\'s storefront.',
  table: 'Table sets priced items as menu lines with a name and price, under a restaurant introduction. Editable sections have no menu-line layout.',
  relay: 'Relay pairs each episode with its artwork and a play action and sets the latest episode apart. Editable sections have no episode rows.',
  gather: 'Gather shows events with a day-and-month date badge and turns agenda text into a timed timeline. Editable sections have neither the date badge nor the timeline.',
  learn: 'Learn lays lessons out as a numbered path that ends in an enrol card. Editable sections have no lesson path or enrol card.',
  index: 'Index numbers every entry like a directory and shows an entry count in its header. Editable sections cannot number rows or count entries.',
  press: 'Press sets a media kit panel above numbered press clippings. Editable sections have no kit panel or numbered clippings.',
  club: 'Club shows a join card and ticket-style items for your meetings. Editable sections have no join card or ticket items.',
  resume: 'Resume turns experience text into a dated timeline and links into dossier entries. Editable sections have no timeline or dossier entries.',
  launch: 'Launch centres a single call-to-action card and feature panels around one next step. Editable sections cannot give one block that emphasis.',
};

export const TEMPLATE_CONVERSIONS: readonly TemplateConversion[] = TEMPLATES.map((template): TemplateConversion => {
  if (template.id === 'shelf') return { id: 'shelf', status: 'convertible', recipe: shopRecipe(SHELF) };
  if (template.id === 'ledger') return { id: 'ledger', status: 'convertible', recipe: shopRecipe(LEDGER) };
  return unavailable(template.id, REASONS[template.id]);
});

export function getTemplateConversion(id: TemplateId): TemplateConversion | undefined {
  return TEMPLATE_CONVERSIONS.find(entry => entry.id === id);
}

/**
 * The one entry point used by the Studio preview and by Apply. Returns the proposed profile with its fidelity report, or the reason nothing
 * is proposed. It validates the proposal with the same validator the server uses, so a result is never offered that cannot be saved.
 */
export function convertToTemplate(profile: CreatorProfile, id: TemplateId, choice: ConversionChoice, capabilities: ConversionCapabilities): ConversionResult {
  const entry = getTemplateConversion(id);
  const name = TEMPLATES.find(template => template.id === id)?.name ?? 'This template';
  if (!entry) return { ok: false, reason: 'Choose one of the available templates.' };
  if (entry.status === 'unavailable') return { ok: false, reason: entry.reason };
  const proposal = entry.recipe(profile, choice, capabilities);
  if ('reason' in proposal) return { ok: false, reason: proposal.reason };
  const loss = centralLoss(name, proposal.items);
  if (loss) return { ok: false, reason: loss };
  const layout = proposal.profile.pageLayout;
  const before = new Map(profile.blocks.map(block => [block.id, block.metadata?.section]));
  return {
    ok: true, templateId: id, name, choice, profile: proposal.profile, fidelity: resolveFidelity(proposal.items),
    layoutVersion: layout?.version === 2 ? 2 : 1, stylingApplied: layout?.version === 2 && Boolean(layout.appearance?.blocks.length),
    sections: layout?.sections.length ?? 0, reassigned: proposal.profile.blocks.filter(block => before.get(block.id) !== block.metadata?.section).length,
  };
}
