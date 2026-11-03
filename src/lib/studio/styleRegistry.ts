import type { ThemeConfig } from '../types';
import type { AppearanceScope } from './appearanceScope';

export type StyleGroupId = 'colors' | 'fonts' | 'background' | 'header' | 'layout' | 'buttons' | 'effects' | 'start-over';
export type StyleDepth = 'essential' | 'advanced';
export interface StyleContext {
  canHideBadge: boolean; planGrant?: string | null;
  /** False when the page has no product links. Absent counts as true, so callers that do not know keep every shop control. */
  hasProducts?: boolean;
}

export interface StyleSetting {
  id: string;
  label: string;
  keywords: readonly string[];
  group: StyleGroupId;
  depth: StyleDepth;
  /** The theme keys this setting owns. A section reset restores the union of its group's keys. */
  themeKeys: readonly (keyof ThemeConfig)[];
  /** True when the setting does something on this page, otherwise the reason it does not. */
  available: (scope: AppearanceScope, theme: ThemeConfig, ctx: StyleContext) => true | string;
  /** Set when the setting is off because of another setting; that setting is focused instead. */
  focusInstead?: string;
}

export interface StyleGroup { id: StyleGroupId; name: string; keywords: readonly string[]; resettable: boolean }

export const STYLE_GROUPS: readonly StyleGroup[] = [
  { id: 'colors', name: 'Colour', keywords: ['colour', 'color', 'colors', 'colours', 'palette', 'theme'], resettable: true },
  { id: 'fonts', name: 'Fonts', keywords: ['typeface', 'text', 'type'], resettable: true },
  { id: 'background', name: 'Background', keywords: ['wallpaper', 'backdrop'], resettable: true },
  { id: 'header', name: 'Header', keywords: ['profile'], resettable: true },
  { id: 'layout', name: 'Layout', keywords: ['arrangement', 'spacing'], resettable: true },
  { id: 'buttons', name: 'Links & icons', keywords: ['links', 'buttons', 'button', 'socials', 'social icons', 'icons'], resettable: true },
  { id: 'effects', name: 'Effects & badge', keywords: ['motion', 'animation', 'footer'], resettable: true },
  { id: 'start-over', name: 'Start over', keywords: ['reset', 'older themes', 'restore'], resettable: false },
];

export const STYLE_REASONS = {
  buttons: 'Your template styles ordinary links. Mark a link as featured or add a sign-up form to use this.',
  photo: 'Add a profile photo in Content first.',
  motion: 'This template handles its own motion.',
  startOver: "Older themes replace this template's design. Use Change template instead.",
  gradient: 'Choose Gradient as the background type first.',
  image: 'Choose Image or Blurred image first.',
  blur: 'Choose Blurred image first.',
  badgeGift: 'A gift year keeps the Flought name on the page.',
  badgePaid: 'Hiding the Flought name needs a paid subscription.',
  noProducts: 'Add a product link in Content to use shop display.',
  solidFill: 'Solid backgrounds use the Background colour under Colour.',
  mesh: 'Choose Mesh first.',
  bgSetByStyle: 'Set by your background',
} as const;

const always = (): true => true;
const needsButtons = (scope: AppearanceScope): true | string => scope.buttons ? true : STYLE_REASONS.buttons;
const needsPhoto = (scope: AppearanceScope): true | string => scope.photo ? true : STYLE_REASONS.photo;
const needsMotion = (scope: AppearanceScope): true | string => scope.motion ? true : STYLE_REASONS.motion;
const needsProducts = (_scope: AppearanceScope, _theme: ThemeConfig, ctx: StyleContext): true | string => ctx.hasProducts === false ? STYLE_REASONS.noProducts : true;
const needsOlder = (scope: AppearanceScope): true | string => scope.updated ? STYLE_REASONS.startOver : true;
const kind = (theme: ThemeConfig): string => theme.bgStyle || 'solid';
const meshOnly = (_scope: AppearanceScope, theme: ThemeConfig): true | string => kind(theme) === 'mesh' ? true : STYLE_REASONS.mesh;

function setting(id: string, label: string, group: StyleGroupId, depth: StyleDepth, themeKeys: readonly (keyof ThemeConfig)[], keywords: readonly string[],
  available: StyleSetting['available'] = always, focusInstead?: string): StyleSetting {
  return { id, label, group, depth, themeKeys, keywords, available, ...(focusInstead ? { focusInstead } : {}) };
}

const BG_TYPE = 'background-type';
/** Registry order is display order and the final tie-break in search. */
export const STYLE_SETTINGS: readonly StyleSetting[] = [
  setting('colors-suggestions', 'Colour suggestions', 'colors', 'essential', ['bgColor', 'titleColor', 'bioColor', 'accentColor'], ['color suggestions', 'palette', 'palettes', 'colour suggestions', 'scheme', 'recommended']),
  setting('colors-randomize', 'Randomise colours', 'colors', 'essential', ['bgColor', 'titleColor', 'bioColor', 'accentColor'], ['randomize colors', 'randomize', 'randomise', 'shuffle', 'random', 'surprise me', 'new colours', 'lock', 'palette', 'harmony']),
  setting('colors-from-one', 'Start from one colour', 'colors', 'essential', ['bgColor', 'titleColor', 'bioColor', 'accentColor'], ['one colour', 'one color', 'single colour', 'generate', 'generator', 'build a palette', 'light', 'dark', 'dark mode', 'pick from screen', 'eyedropper', 'brand colour', 'palette']),
  setting('colors-background', 'Background colour', 'colors', 'essential', ['bgColor'], ['colour', 'color', 'background color', 'page color', 'backdrop', 'wallpaper']),
  setting('colors-title', 'Title colour', 'colors', 'essential', ['titleColor'], ['colour', 'color', 'title color', 'heading color', 'name color', 'ink']),
  setting('colors-text', 'Text colour', 'colors', 'essential', ['bioColor'], ['colour', 'color', 'text color', 'bio color', 'body color', 'description']),
  setting('colors-accent', 'Accent colour', 'colors', 'essential', ['accentColor'], ['colour', 'color', 'accent color', 'highlight', 'brand color', 'link color']),

  setting('fonts-pairings', 'Font pairings', 'fonts', 'essential', ['titleFontFamily', 'fontFamily'], ['typeface', 'typography', 'fonts together', 'recommended']),
  setting('fonts-heading', 'Heading font', 'fonts', 'essential', ['titleFontFamily'], ['typeface', 'title font', 'name font', 'headline']),
  setting('fonts-body', 'Body font', 'fonts', 'essential', ['fontFamily'], ['typeface', 'text font', 'paragraph']),
  setting('fonts-size', 'Text size', 'fonts', 'advanced', ['textSize'], ['font size', 'bigger', 'smaller', 'larger', 'type size']),

  setting(BG_TYPE, 'Background type', 'background', 'essential', ['bgStyle', 'bgFromBrand'], ['solid', 'gradient', 'image', 'photo', 'blur', 'wallpaper', 'backdrop', 'mesh']),
  setting('background-color', 'Fallback colour', 'background', 'essential', ['bgColor'], ['colour', 'color', 'fallback color', 'behind the image', 'base color', 'wallpaper'],
    (_scope, theme) => kind(theme) === 'solid' ? STYLE_REASONS.solidFill : true, 'colors-background'),
  setting('background-mesh-starters', 'Mesh palettes', 'background', 'essential', ['bgMeshColors'], ['mesh', 'starter', 'starters', 'palette', 'colour blend', 'wallpaper', 'curated'], meshOnly, BG_TYPE),
  setting('background-mesh-variant', 'Mesh style', 'background', 'essential', ['bgMeshVariant'], ['mesh', 'blobs', 'haze', 'gradient', 'wallpaper', 'variant'], meshOnly, BG_TYPE),
  setting('background-mesh-colors', 'Mesh colours', 'background', 'essential', ['bgMeshColors'], ['mesh', 'colour', 'color', 'mesh colors', 'stops', 'lock', 'randomize', 'wallpaper'], meshOnly, BG_TYPE),
  setting('background-mesh-motion', 'Mesh motion', 'background', 'essential', ['bgMeshMotion'], ['mesh', 'animation', 'settle', 'still', 'replay', 'reduced motion'], meshOnly, BG_TYPE),
  setting('background-gradient-presets', 'Gradient presets', 'background', 'essential', ['bgGradient'], ['gradient', 'colour blend', 'wallpaper'],
    (_scope, theme) => kind(theme) === 'gradient' ? true : STYLE_REASONS.gradient, BG_TYPE),
  setting('background-image', 'Background image', 'background', 'essential', ['bgImageUrl'], ['photo', 'picture', 'upload', 'wallpaper'],
    (_scope, theme) => ['image', 'blur'].includes(kind(theme)) ? true : STYLE_REASONS.image, BG_TYPE),
  setting('background-gradient', 'Custom gradient', 'background', 'advanced', ['bgGradient'], ['css', 'linear gradient', 'paste', 'colour blend'],
    (_scope, theme) => kind(theme) === 'gradient' ? true : STYLE_REASONS.gradient, BG_TYPE),
  setting('background-position', 'Image focal point', 'background', 'advanced', ['bgPosition'], ['position', 'crop', 'focus', 'align image', 'top', 'center'],
    (_scope, theme) => ['image', 'blur'].includes(kind(theme)) ? true : STYLE_REASONS.image, BG_TYPE),
  setting('background-overlay', 'Dark overlay', 'background', 'advanced', ['bgOverlayOpacity'], ['darken', 'scrim', 'tint', 'readability', 'shade'],
    (_scope, theme) => ['image', 'blur'].includes(kind(theme)) ? true : STYLE_REASONS.image, BG_TYPE),
  setting('background-blur', 'Blur', 'background', 'advanced', ['bgBlur'], ['soften', 'frosted', 'defocus'],
    (_scope, theme) => kind(theme) === 'blur' ? true : STYLE_REASONS.blur, BG_TYPE),
  setting('background-mesh-scale', 'Mesh size', 'background', 'advanced', ['bgMeshScale'], ['mesh', 'scale', 'bigger', 'smaller', 'blobs', 'wallpaper'], meshOnly, BG_TYPE),
  setting('background-mesh-intensity', 'Mesh strength', 'background', 'advanced', ['bgMeshIntensity'], ['mesh', 'intensity', 'opacity', 'subtle', 'stronger', 'wallpaper'], meshOnly, BG_TYPE),
  setting('background-mesh-seed', 'New arrangement', 'background', 'advanced', ['bgMeshSeed'], ['mesh', 'seed', 'shuffle', 'reshuffle', 'random', 'wallpaper'], meshOnly, BG_TYPE),

  setting('header-style', 'Header style', 'header', 'essential', ['headerLayout'], ['cover photo', 'hero', 'banner', 'classic', 'top of page']),
  setting('header-cover', 'Cover image', 'header', 'essential', ['coverImageUrl'], ['cover photo', 'banner', 'hero image', 'header image', 'picture']),
  setting('header-alignment', 'Alignment', 'header', 'essential', ['profileLayout'], ['centred', 'centered', 'left', 'card', 'profile layout']),
  setting('header-photo-shape', 'Photo shape', 'header', 'advanced', ['avatarShape'], ['avatar', 'profile picture', 'profile photo', 'circle', 'round', 'square'], needsPhoto),
  setting('header-photo-size', 'Photo size', 'header', 'advanced', ['avatarSize'], ['avatar', 'profile picture', 'profile photo', 'bigger', 'smaller'], needsPhoto),
  setting('header-photo-border', 'Photo border', 'header', 'advanced', ['avatarBorderColor'], ['avatar', 'profile picture', 'outline', 'ring', 'colour'], needsPhoto),
  setting('header-logo', 'Logo', 'header', 'advanced', ['logoUrl'], ['brand mark', 'upload', 'picture']),
  setting('header-show-name', 'Show display name', 'header', 'advanced', ['showTitle'], ['hide name', 'title', 'heading']),
  setting('header-show-bio', 'Show bio', 'header', 'advanced', ['showBio'], ['hide bio', 'description', 'about']),
  setting('header-show-verified', 'Show verified badge', 'header', 'advanced', ['showVerifiedBadge'], ['tick', 'check mark', 'verification']),

  setting('layout-arrangement', 'Arrangement', 'layout', 'essential', ['contentLayout'], ['layout', 'single column', 'grid', 'two columns', 'magazine', 'list', 'schedule', 'stack', 'editorial']),
  setting('layout-width', 'Page width', 'layout', 'advanced', ['contentWidth'], ['narrow', 'wide', 'comfortable', 'size']),
  setting('layout-spacing', 'Spacing between items', 'layout', 'essential', ['density'], ['gap', 'tight', 'compact', 'padding', 'density']),
  setting('layout-shop-view', 'Product view', 'layout', 'advanced', ['productView'], ['showcase', 'compact', 'price list', 'shop'], needsProducts),
  setting('layout-shop-images', 'Product images', 'layout', 'advanced', ['catalogImageMode'], ['auto', 'hide', 'shop images'], needsProducts),
  setting('layout-shop-density', 'Shop density', 'layout', 'advanced', ['catalogDensity'], ['comfortable', 'compact', 'shop'], needsProducts),

  setting('buttons-style', 'Button style', 'buttons', 'essential', ['buttonStyle'], ['links', 'link style', 'fill', 'outline', 'glass', 'shadow', 'solid'], needsButtons),
  setting('buttons-corners', 'Corners', 'buttons', 'advanced', ['buttonShape'], ['button corners', 'radius', 'rounded', 'pill', 'square', 'links'], needsButtons),
  setting('buttons-background', 'Button background', 'buttons', 'advanced', ['buttonColor'], ['button colour', 'link background', 'fill color'], needsButtons),
  setting('buttons-text', 'Button text', 'buttons', 'advanced', ['buttonTextColor'], ['button colour', 'link text', 'label color'], needsButtons),
  setting('buttons-border', 'Button border', 'buttons', 'advanced', ['buttonBorderColor'], ['button colour', 'link border', 'outline color'], needsButtons),
  setting('buttons-icon-style', 'Icon style', 'buttons', 'advanced', ['socialIconStyle'], ['socials', 'social icons', 'minimal', 'circle', 'pill', 'platform colors']),
  setting('buttons-icon-color', 'Icon colour', 'buttons', 'advanced', ['socialIconColor'], ['socials', 'social icons', 'colour', 'color', 'icon color']),
  setting('buttons-icon-placement', 'Icon placement', 'buttons', 'advanced', ['socialPosition'], ['socials', 'social icons', 'above', 'below', 'position']),

  setting('effects-visual', 'Visual effect', 'effects', 'advanced', ['visualEffect'], ['sparkle', 'glow', 'gradient shift', 'animation', 'motion'], needsMotion),
  setting('effects-entrance', 'Animate page entrance', 'effects', 'advanced', ['animateEntrance'], ['animation', 'motion', 'fade in', 'intro'], needsMotion),
  setting('effects-badge', 'Show Flought badge', 'effects', 'advanced', ['badgeEnabled'], ['footer', 'branding', 'watermark', 'logo', 'hide flought'],
    (_scope, _theme, ctx) => ctx.canHideBadge ? true : ctx.planGrant === 'gift' ? STYLE_REASONS.badgeGift : STYLE_REASONS.badgePaid),

  setting('start-over-themes', 'Older themes', 'start-over', 'essential', ['themePresetId'], ['presets', 'replace theme', 'whole theme', 'reset'], needsOlder),
  setting('start-over-flought-light', 'Reset whole theme to Flought Light', 'start-over', 'essential', [], ['reset', 'default', 'start again', 'clear everything', 'whole theme'], needsOlder),
];

export function styleGroup(id: StyleGroupId): StyleGroup {
  return STYLE_GROUPS.find(group => group.id === id) ?? STYLE_GROUPS[0];
}
export function styleSetting(id: string): StyleSetting | undefined {
  return STYLE_SETTINGS.find(item => item.id === id);
}
export function settingsOf(group: StyleGroupId): StyleSetting[] {
  return STYLE_SETTINGS.filter(item => item.group === group);
}
export function hasAdvanced(group: StyleGroupId): boolean {
  return STYLE_SETTINGS.some(item => item.group === group && item.depth === 'advanced');
}
export function hasEssential(group: StyleGroupId): boolean {
  return STYLE_SETTINGS.some(item => item.group === group && item.depth === 'essential');
}
/** The keys a section reset restores: every key owned by a setting in the group. */
export function groupResetKeys(group: StyleGroupId): (keyof ThemeConfig)[] {
  return [...new Set(settingsOf(group).flatMap(item => item.themeKeys))];
}

/** A group with nothing essential opens with its advanced settings already showing. */
export function shownDepth(group: StyleGroupId, expanded: boolean): StyleDepth {
  return expanded || !hasEssential(group) ? 'advanced' : 'essential';
}

export function settingAvailability(item: StyleSetting, scope: AppearanceScope, theme: ThemeConfig, ctx: StyleContext): true | string {
  return item.available(scope, theme, ctx);
}

/** Whether a control is on screen in its open group: the right group and depth, and it does something here. */
export function isStyleVisible(id: string, group: StyleGroupId, expanded: boolean, scope: AppearanceScope, theme: ThemeConfig, ctx: StyleContext): boolean {
  const item = styleSetting(id);
  if (!item || item.group !== group) return false;
  if (item.depth === 'advanced' && shownDepth(group, expanded) !== 'advanced') return false;
  return item.available(scope, theme, ctx) === true;
}

export interface UnavailableRow { reason: string; labels: string[]; ids: string[] }
/**
 * Settings this template cannot use, one row per distinct reason. Settings that are off only because of another
 * setting (they carry focusInstead) are left out: choosing that setting brings them back.
 */
export function unavailableRows(group: StyleGroupId, expanded: boolean, scope: AppearanceScope, theme: ThemeConfig, ctx: StyleContext): UnavailableRow[] {
  const rows = new Map<string, UnavailableRow>();
  for (const item of settingsOf(group)) {
    if (item.focusInstead) continue;
    if (item.depth === 'advanced' && shownDepth(group, expanded) !== 'advanced') continue;
    const result = item.available(scope, theme, ctx);
    if (result === true) continue;
    const row = rows.get(result) ?? { reason: result, labels: [], ids: [] };
    row.labels.push(item.label);
    row.ids.push(item.id);
    rows.set(result, row);
  }
  return [...rows.values()];
}

/** Lowercase, accents and marks removed, "&" read as "and", everything else that is not a letter or number a space. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function tokens(text: string): string[] {
  const folded = foldText(text);
  return folded ? folded.split(' ') : [];
}
function bestPrefix(token: string, pool: readonly string[]): boolean {
  return pool.some(word => word.startsWith(token));
}

export interface StyleMatch { setting: StyleSetting; score: number }

/** The points for one query word: 3 in the label, 2 in a keyword, 1 in the group name, 0 when it starts none of them. */
function wordPoints(word: string, label: readonly string[], keywords: readonly string[], groupWords: readonly string[]): number {
  if (bestPrefix(word, label)) return 3;
  if (bestPrefix(word, keywords)) return 2;
  return bestPrefix(word, groupWords) ? 1 : 0;
}

/** Null when any query word matches nothing about the setting; otherwise the summed points plus the whole-query label bonus. */
function scoreSetting(item: StyleSetting, words: readonly string[], folded: string): number | null {
  const label = tokens(item.label);
  const keywords = item.keywords.flatMap(tokens);
  const group = styleGroup(item.group);
  const groupWords = [...tokens(group.name), ...group.keywords.flatMap(tokens)];
  let score = 0;
  for (const word of words) {
    const points = wordPoints(word, label, keywords, groupWords);
    if (!points) return null;
    score += points;
  }
  return foldText(item.label).startsWith(folded) ? score + 2 : score;
}
/**
 * Every query word must start a word in the label (3 points), a keyword (2) or the group name (1). A label that
 * starts with the whole query earns 2 more. Ties go to essential settings, then registry order.
 */
export function searchStyleSettings(query: string): StyleMatch[] {
  const words = tokens(query);
  if (!words.length) return [];
  const folded = foldText(query);
  const matches: StyleMatch[] = [];
  for (const item of STYLE_SETTINGS) {
    const score = scoreSetting(item, words, folded);
    if (score !== null) matches.push({ setting: item, score });
  }
  const position = new Map(STYLE_SETTINGS.map((item, index) => [item.id, index]));
  return matches.sort((a, b) => b.score - a.score
    || Number(a.setting.depth === 'advanced') - Number(b.setting.depth === 'advanced')
    || (position.get(a.setting.id) ?? 0) - (position.get(b.setting.id) ?? 0));
}
