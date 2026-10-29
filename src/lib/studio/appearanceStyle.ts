import { APPEARANCE_LIMITS, type BlockStyle, type CreatorAppearance, type SectionStyle } from '../creatorAppearanceTypes';
import type { CreatorProfile } from '../types';
import { appearanceReferencesMatchProfile } from '../validation/appearanceReferences';
import { validateCreatorAppearance } from '../validation/creatorAppearance';
import type { ContentAction, ContentPatch } from './contentHistory';

export type AppearanceResult = { ok: true; profile: CreatorProfile } | { ok: false; profile: CreatorProfile; error: string };

/** A key set to undefined means "inherit again": it is removed rather than stored. */
export type StylePatch<T> = { [K in keyof T]?: T[K] | undefined };

const EMPTY: CreatorAppearance = { version: 1, blocks: [], sections: [], presets: [] };

function activeV2(profile: CreatorProfile): Extract<NonNullable<CreatorProfile['pageLayout']>, { version: 2 }> | undefined {
  const layout = profile.pageLayout;
  return layout?.version === 2 && layout.enabled ? layout : undefined;
}

export function blockStyleOf(profile: CreatorProfile, blockId: string): BlockStyle {
  const layout = profile.pageLayout;
  return layout?.version === 2 ? layout.appearance?.blocks.find(entry => entry.blockId === blockId)?.style ?? {} : {};
}

export function sectionStyleOf(profile: CreatorProfile, sectionId: string): SectionStyle {
  const layout = profile.pageLayout;
  return layout?.version === 2 ? layout.appearance?.sections.find(entry => entry.sectionId === sectionId)?.style ?? {} : {};
}

function merged<T extends object>(current: T, patch: StylePatch<T> | null): T {
  if (patch === null) return {} as T;
  const next: Record<string, unknown> = { ...(current as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

/** Nothing left to say: the whole appearance object disappears, so an unstyled page is exactly what it was before styling. */
function emptyAppearance(appearance: CreatorAppearance): boolean {
  return !appearance.blocks.length && !appearance.sections.length && !appearance.header && !appearance.presets.length;
}

function withAppearance(profile: CreatorProfile, appearance: CreatorAppearance): AppearanceResult {
  const layout = activeV2(profile);
  if (!layout) return { ok: false, profile, error: 'Builder layout is not active.' };
  const { appearance: _previous, ...rest } = layout;
  void _previous;
  if (emptyAppearance(appearance)) return { ok: true, profile: { ...profile, pageLayout: rest } };
  const clean = validateCreatorAppearance(appearance);
  if (!clean || !appearanceReferencesMatchProfile(clean, { pageLayout: layout, blocks: profile.blocks })) return { ok: false, profile, error: 'Invalid style or content reference.' };
  return { ok: true, profile: { ...profile, pageLayout: { ...rest, appearance: clean } } };
}

/** Sets, changes or (with null) resets one block's style. An entry whose style ends up empty is removed. */
export function updateBlockStyle(profile: CreatorProfile, blockId: string, patch: StylePatch<BlockStyle> | null): AppearanceResult {
  const layout = activeV2(profile);
  if (!layout) return { ok: false, profile, error: 'Builder layout is not active.' };
  if (!profile.blocks.some(block => block.id === blockId)) return { ok: false, profile, error: 'Content no longer exists.' };
  const appearance = layout.appearance ?? EMPTY;
  const style = merged(blockStyleOf(profile, blockId), patch);
  const others = appearance.blocks.filter(entry => entry.blockId !== blockId);
  const exists = appearance.blocks.some(entry => entry.blockId === blockId);
  const blocks = !Object.keys(style).length ? others
    : exists ? appearance.blocks.map(entry => entry.blockId === blockId ? { blockId, style } : entry) : [...others, { blockId, style }];
  if (blocks.length > APPEARANCE_LIMITS.blocks) return { ok: false, profile, error: 'Too many styled items.' };
  return withAppearance(profile, { ...appearance, blocks });
}

export function updateSectionStyle(profile: CreatorProfile, sectionId: string, patch: StylePatch<SectionStyle> | null): AppearanceResult {
  const layout = activeV2(profile);
  if (!layout) return { ok: false, profile, error: 'Builder layout is not active.' };
  if (!layout.sections.some(section => section.id === sectionId)) return { ok: false, profile, error: 'Section no longer exists.' };
  const appearance = layout.appearance ?? EMPTY;
  const style = merged(sectionStyleOf(profile, sectionId), patch);
  const others = appearance.sections.filter(entry => entry.sectionId !== sectionId);
  const exists = appearance.sections.some(entry => entry.sectionId === sectionId);
  const sections = !Object.keys(style).length ? others
    : exists ? appearance.sections.map(entry => entry.sectionId === sectionId ? { sectionId, style } : entry) : [...others, { sectionId, style }];
  return withAppearance(profile, { ...appearance, sections });
}

export type AppearanceCommit = (action: ContentAction, title: string, patch: ContentPatch) => boolean | void;

/** One guarded history entry per style change. Returns false when the change was invalid or the history refused it. */
export function commitBlockStyle(profile: CreatorProfile, blockId: string, patch: StylePatch<BlockStyle> | null, commit: AppearanceCommit, onError: (message: string) => void): boolean {
  const result = updateBlockStyle(profile, blockId, patch);
  if (!result.ok) { onError(result.error); return false; }
  const title = profile.blocks.find(block => block.id === blockId)?.title || 'Untitled';
  return commit('style', title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout }) !== false;
}

export function commitSectionStyle(profile: CreatorProfile, sectionId: string, patch: StylePatch<SectionStyle> | null, commit: AppearanceCommit, onError: (message: string) => void): boolean {
  const result = updateSectionStyle(profile, sectionId, patch);
  if (!result.ok) { onError(result.error); return false; }
  const title = profile.pageLayout?.sections.find(section => section.id === sectionId)?.name || 'Section';
  return commit('style', title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout }) !== false;
}
