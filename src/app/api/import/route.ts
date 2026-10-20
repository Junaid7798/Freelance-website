import { NextRequest, NextResponse } from 'next/server';
import type { ArchetypeId, CreatorProfile } from '@/lib/types';
import { normalizeLinktreeHandle } from '@/lib/linktreeInput';
import { assertSameOrigin, clientAddress, HttpError, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { ImportError, scrapeLinktree } from './scrape';

const ARCHETYPES: ArchetypeId[] = ['bento', 'editorial', 'sonic', 'local'];
const TRIAL_LENGTH_MS = 14 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    assertSameOrigin(req);
    await assertRateLimit('import:' + clientAddress(req), 8, 10 * 60 * 1000);
    const body = await readJson(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ success: false, error: 'A Linktree URL or handle is required.' }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    const handle = normalizeLinktreeHandle(input.url || input.handle);
    if (!handle) {
      return NextResponse.json({ success: false, error: 'Enter a valid linktr.ee profile URL or available handle.' }, { status: 400 });
    }
    const archetype = input.archetype ?? 'bento';
    if (typeof archetype !== 'string' || !ARCHETYPES.includes(archetype as ArchetypeId)) {
      return NextResponse.json({ success: false, error: 'Choose a supported layout.' }, { status: 400 });
    }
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
    if (error instanceof HttpError) return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    const knownError = error instanceof ImportError;
    return NextResponse.json({
      success: false,
      error: knownError ? error.message : 'Import failed. Please try again later.',
    }, { status: knownError ? error.status : 502 });
  }
}
