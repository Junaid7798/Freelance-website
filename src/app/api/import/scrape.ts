import { isSafeUrl } from '@/lib/urlSafety';
import type { ProfileBlock } from '@/lib/types';

// The whole import, retries included. The browser gives up at 10 s, so the server answers before that.
const IMPORT_TIMEOUT_MS = 8500;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 350;
// Production logs showed linktr.ee answering 406 (and resetting connections) to a bare "compatible; bot" User-Agent while
// serving the same page to a browser-shaped one, so real handles failed. The request is a browser-shaped one that still
// names Flought; it fetches only the public page the owner asked to import.
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 FloughtImport/1.0 (+https://flought.com)',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};
const UNREACHABLE = 'Linktree is not answering right now; it sometimes turns away automated requests. Try again in a moment, or add your links by hand in Studio.';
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
  // Linktree's edge sometimes resets or refuses a single request (a dropped connection, 403, 429 or 5xx) and answers the
  // next one, so those are retried a couple of times inside the same deadline. A 404, a redirect or an unreadable page
  // is a real answer and is never retried.
  const attempt = async (): Promise<ScrapedProfile | 'retry'> => {
    let response: Response;
    try {
      response = await fetch(`https://linktr.ee/${encodeURIComponent(handle)}`, {
        signal: controller.signal, redirect: 'manual', cache: 'no-store',
        headers: REQUEST_HEADERS,
      });
    } catch (error) {
      if (controller.signal.aborted) throw error;
      const cause = (error as { cause?: { code?: unknown } }).cause;
      console.warn('linktree import: request failed', { handle, error: error instanceof Error ? error.name : 'unknown', code: typeof cause?.code === 'string' ? cause.code : undefined });
      return 'retry';
    }
    if (response.status >= 300 && response.status < 400) {
      throw new ImportError('This Linktree redirects elsewhere. Import its direct profile URL.', 422);
    }
    if (response.status === 404) throw new ImportError('Linktree profile not found.', 404);
    if (!response.ok) {
      console.warn('linktree import: refused', { handle, status: response.status, server: response.headers.get('server') ?? undefined, cfMitigated: response.headers.get('cf-mitigated') ?? undefined });
      return 'retry';
    }
    return parseScrapedProfile(await readBoundedBody(response), handle);
  };
  const request = async (): Promise<ScrapedProfile> => {
    for (let tries = 1; tries <= MAX_ATTEMPTS; tries += 1) {
      const result = await attempt();
      if (result !== 'retry') return result;
      if (tries < MAX_ATTEMPTS) await new Promise<void>((resolve) => { setTimeout(resolve, RETRY_DELAY_MS * tries); });
    }
    throw new ImportError(UNREACHABLE, 502);
  };
  try {
    return await Promise.race([request(), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    controller.abort();
  }
}
