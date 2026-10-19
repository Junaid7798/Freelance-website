import { NextRequest, NextResponse } from 'next/server';
import type { ArchetypeId, CreatorProfile } from '@/lib/types';
import { normalizeLinktreeHandle } from '@/lib/linktreeInput';
import { clientAddress, HttpError } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { ImportError, scrapeLinktree } from './scrape';

const ARCHETYPES: ArchetypeId[] = ['bento', 'editorial', 'sonic', 'local'];
const TRIAL_LENGTH_MS = 14 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'A valid JSON request is required.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ success: false, error: 'A Linktree URL or handle is required.' }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const handle = normalizeLinktreeHandle(input.url || input.handle);
  try { assertRateLimit('import:' + clientAddress(req), 8, 10 * 60 * 1000); }
  catch (error) {
    const message = error instanceof HttpError ? error.message : 'Too many requests. Please wait and try again.';
    return NextResponse.json({ success: false, error: message }, { status: 429 });
  }
  if (!handle) {
    return NextResponse.json({ success: false, error: 'Enter a valid linktr.ee profile URL or available handle.' }, { status: 400 });
  }
  const archetype = input.archetype ?? 'bento';
  if (typeof archetype !== 'string' || !ARCHETYPES.includes(archetype as ArchetypeId)) {
    return NextResponse.json({ success: false, error: 'Choose a supported layout.' }, { status: 400 });
  }
  try {
    const scraped = await scrapeLinktree(handle);
    const profile: CreatorProfile = {
      id: `imported-${handle}-${Date.now()}`, username: handle,
      displayName: scraped.displayName, bio: scraped.bio, avatarUrl: scraped.avatarUrl,
      archetypeId: archetype as ArchetypeId, planStatus: 'trial',
      trialEndsAt: new Date(Date.now() + TRIAL_LENGTH_MS).toISOString(),
      isVerified: false, importedFrom: `https://linktr.ee/${handle}`,
      socials: [], blocks: scraped.blocks,
      themeConfig: { accentColor: '#0ea5e9', badgeEnabled: false },
    };
    return NextResponse.json({ success: true, profile });
  } catch (error: unknown) {
    const knownError = error instanceof ImportError;
    return NextResponse.json({
      success: false,
      error: knownError ? error.message : 'Import failed. Please try again later.',
    }, { status: knownError ? error.status : 502 });
  }
}
