import 'server-only';

import type { CreatorProfile } from '../types';
import { normalizeHandle } from '../handles';
import { HttpError } from './http';
import { getEditorProfile } from '@/lib/server/profiles';
import { minimumStudioWriterVersion } from './studioWriter';

const PAUSED_MESSAGE = 'Layout and product changes are temporarily paused. Your unsaved edits are kept. You can save other changes while preserving the saved layout and products.';
const BASELINE_MESSAGE = 'Could not verify this saved profile. Reopen it before saving again. Your unsaved edits are kept.';

export function layoutCommerceWritesEnabled(): boolean {
  const minimum = minimumStudioWriterVersion();
  return process.env.LAYOUT_COMMERCE_WRITES_ENABLED === 'true' && minimum !== null && minimum >= 1;
}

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

export async function assertLayoutCommerceWrite(profile: CreatorProfile, owner: string, revision: number, sourceHandle?: string): Promise<void> {
  if (layoutCommerceWritesEnabled()) return;
  const incoming = protectedProjection(profile);
  if (minimumStudioWriterVersion() === 0) {
    if (incoming !== protectedProjection(null)) throw new HttpError(409, PAUSED_MESSAGE);
    return;
  }
  const previous = await getEditorProfile(sourceHandle || profile.username, owner);
  if (!previous.canEdit || previous.profile && previous.profile.id !== profile.id || !previous.profile && revision > 0) {
    throw new HttpError(409, BASELINE_MESSAGE);
  }
  if (incoming !== protectedProjection(previous.profile)) throw new HttpError(409, PAUSED_MESSAGE);
}
