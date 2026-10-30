import 'server-only';

import type { CreatorProfile } from '../types';
import { normalizeHandle } from '../handles';
import { HttpError } from './http';
import { findStoredProfile, getEditorProfile } from '@/lib/server/profiles';
import { builderSchemaReady } from '@/lib/server/builderSchema';
import { minimumStudioWriterVersion } from './studioWriter';
import { BUILDER_LAYOUT_WRITER_VERSION, STUDIO_RELOAD_CODE, STUDIO_RELOAD_MESSAGE } from '../studioWriter';

const PAUSED_MESSAGE = 'Layout and product changes are temporarily paused. Your unsaved edits are kept. You can save other changes while preserving the saved layout and products.';
const BUILDER_UNAVAILABLE_MESSAGE = 'Freeform placement saving is not available yet. Your changes are kept in this session.';
const BUILDER_STORED_MESSAGE = 'This page uses freeform placement, which cannot be saved right now. Your changes are kept in this session.';
const STORED_UNREADABLE_MESSAGE = 'This saved page could not be read, so it was not changed. Reload before saving again. Your unsaved edits are kept.';
const BASELINE_MESSAGE = 'Could not verify this saved profile. Reopen it before saving again. Your unsaved edits are kept.';

export function layoutCommerceWritesEnabled(): boolean {
  const minimum = minimumStudioWriterVersion();
  return process.env.LAYOUT_COMMERCE_WRITES_ENABLED === 'true' && minimum !== null && minimum >= 1;
}

/** True when the environment asks for builder layout writes. This alone is NOT the capability: use builderLayoutCapability(). */
export function builderLayoutRequested(): boolean {
  return process.env.BUILDER_LAYOUT_WRITES_ENABLED === 'true';
}

/**
 * Builder (version 2) layouts are written only when the server opts in, every reader and the SQL are deployed (minimum writer 2),
 * the layout/commerce capability they build on is on, and (Supabase) the database reports the builder schema. Defaults to disabled.
 * The schema check is cached briefly and fails closed, so the editor is never told freeform saving works when the database cannot take it.
 */
export async function builderLayoutCapability(): Promise<boolean> {
  const minimum = minimumStudioWriterVersion();
  if (!builderLayoutRequested() || minimum === null || minimum < BUILDER_LAYOUT_WRITER_VERSION || !layoutCommerceWritesEnabled()) return false;
  return builderSchemaReady();
}

const reloadRequired = (): HttpError => new HttpError(426, STUDIO_RELOAD_MESSAGE, undefined, STUDIO_RELOAD_CODE);

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)
    .sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, canonical(item)]));
}

const SHOP_THEME_KEYS = ['productView', 'catalogImageMode', 'catalogDensity', 'catalogPosition'] as const;

function shopThemeProjection(theme: CreatorProfile['themeConfig'] | undefined): Record<string, unknown> | undefined {
  if (!theme) return undefined;
  const slice = Object.fromEntries(SHOP_THEME_KEYS.flatMap(key => theme[key] === undefined ? [] : [[key, theme[key]]]));
  return Object.keys(slice).length ? slice : undefined;
}

function protectedProjection(profile: CreatorProfile | null): string {
  const blocks = (profile?.blocks ?? []).flatMap(block => {
    const { product, section, span } = block.metadata ?? {};
    if (product === undefined && section === undefined && span === undefined) return [];
    return [{ id: block.id, product, section, span }];
  }).sort((left, right) => left.id.localeCompare(right.id));
  return JSON.stringify(canonical({ pageLayout: profile?.pageLayout, commerce: profile?.commerce, blocks, theme: shopThemeProjection(profile?.themeConfig) }));
}

export function safeSourceHandle(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  const normalized = normalizeHandle(value);
  if (typeof value !== 'string' || !normalized || normalized !== value) throw new HttpError(400, 'Invalid saved profile handle.');
  return normalized;
}

export async function assertLayoutCommerceWrite(profile: CreatorProfile, owner: string, revision: number, sourceHandle: string | undefined, writerVersion: number): Promise<void> {
  const builder = await builderLayoutCapability();
  if (profile.pageLayout?.version === 2) {
    if (!builder) throw new HttpError(409, BUILDER_UNAVAILABLE_MESSAGE);
    if (writerVersion < BUILDER_LAYOUT_WRITER_VERSION) throw reloadRequired();
    return;
  }
  type Previous = Awaited<ReturnType<typeof getEditorProfile>>;
  let loaded: Promise<Previous> | undefined;
  const previousProfile = (): Promise<Previous> => loaded ??= getEditorProfile(sourceHandle || profile.username, owner);
  // A writer that cannot see freeform placement must never replace a saved builder layout with a body that lacks it.
  // A stored page this server cannot fully validate may hold one, so it is never replaced either.
  if (!(builder && writerVersion >= BUILDER_LAYOUT_WRITER_VERSION) && revision > 0) {
    const stored = await findStoredProfile(profile.id, owner, sourceHandle ? [sourceHandle, profile.username] : [profile.username]);
    if (stored.kind === 'unreadable') throw new HttpError(409, STORED_UNREADABLE_MESSAGE);
    if (stored.kind === 'readable' && stored.editor.profile?.pageLayout?.version === 2) {
      throw writerVersion < BUILDER_LAYOUT_WRITER_VERSION ? reloadRequired() : new HttpError(409, BUILDER_STORED_MESSAGE);
    }
  }
  if (layoutCommerceWritesEnabled()) return;
  const incoming = protectedProjection(profile);
  if (minimumStudioWriterVersion() === 0) {
    if (incoming !== protectedProjection(null)) throw new HttpError(409, PAUSED_MESSAGE);
    return;
  }
  const previous = await previousProfile();
  if (!previous.canEdit || previous.profile && previous.profile.id !== profile.id || !previous.profile && revision > 0) {
    throw new HttpError(409, BASELINE_MESSAGE);
  }
  if (incoming !== protectedProjection(previous.profile)) throw new HttpError(409, PAUSED_MESSAGE);
}
