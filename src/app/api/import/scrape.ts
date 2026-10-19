import { isSafeUrl } from '@/lib/urlSafety';
import type { ProfileBlock } from '@/lib/types';

const IMPORT_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 1024 * 1024;
const MAX_IMPORTED_LINKS = 50;
const MAX_URL_LENGTH = 2048;

export interface ScrapedProfile {
  displayName: string;
  bio: string;
  avatarUrl: string;
  blocks: ProfileBlock[];
}

export class ImportError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ImportError';
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function text(value: unknown, fallback: string, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) || fallback : fallback;
}

export function parseScrapedProfile(html: string, handle: string): ScrapedProfile {
  const script = html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!script) throw new ImportError('This profile could not be read. Linktree may have changed its page format.', 502);
  let parsed: unknown;
  try {
    parsed = JSON.parse(script);
  } catch {
    throw new ImportError('Linktree returned invalid profile data. Please try again later.', 502);
  }
  const props = asRecord(asRecord(parsed)?.props);
  const page = asRecord(props?.pageProps);
  const account = asRecord(page?.account);
  if (!account) throw new ImportError('No readable Linktree profile was found.', 422);
  const links = Array.isArray(page?.links) ? page.links : Array.isArray(account.links) ? account.links : [];
  const blocks: ProfileBlock[] = [];
  for (const candidate of links.slice(0, MAX_IMPORTED_LINKS)) {
    const link = asRecord(candidate);
    if (!link || !isSafeUrl(link.url) || link.url.length > MAX_URL_LENGTH) continue;
    blocks.push({
      id: `imported-link-${blocks.length + 1}`, type: 'link',
      title: text(link.title, 'Link', 100), destinationUrl: link.url.trim(),
      isActive: true, sortOrder: blocks.length + 1,
    });
  }
  const avatar = account.profilePictureUrl || account.avatar;
  return {
    displayName: text(account.pageTitle || account.name, handle, 80),
    bio: text(account.description, '', 300),
    avatarUrl: isSafeUrl(avatar) && avatar.length <= MAX_URL_LENGTH ? avatar.trim() : '', blocks,
  };
}

async function readBoundedBody(response: Response): Promise<string> {
  const advertisedLength = Number(response.headers.get('content-length'));
  if (advertisedLength > MAX_RESPONSE_BYTES) throw new ImportError('Linktree returned an oversized page.', 502);
  if (!response.body) throw new ImportError('Linktree returned an empty page.', 502);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let html = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return html + decoder.decode();
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new ImportError('Linktree returned an oversized page.', 502);
      }
      html += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function scrapeLinktree(handle: string): Promise<ScrapedProfile> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject): void => {
    timeoutId = setTimeout((): void => {
      controller.abort();
      reject(new ImportError('Linktree took too long to respond. Please try again.', 504));
    }, IMPORT_TIMEOUT_MS);
  });
  const request = async (): Promise<ScrapedProfile> => {
    const response = await fetch(`https://linktr.ee/${encodeURIComponent(handle)}`, {
      signal: controller.signal, redirect: 'manual', cache: 'no-store',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FloughtImport/1.0)' },
    });
    if (response.status >= 300 && response.status < 400) {
      throw new ImportError('This Linktree redirects elsewhere. Import its direct profile URL.', 422);
    }
    if (!response.ok) {
      throw new ImportError(response.status === 404 ? 'Linktree profile not found.' : 'Linktree could not be reached. Please try again later.', response.status === 404 ? 404 : 502);
    }
    return parseScrapedProfile(await readBoundedBody(response), handle);
  };
  try {
    return await Promise.race([request(), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    controller.abort();
  }
}
