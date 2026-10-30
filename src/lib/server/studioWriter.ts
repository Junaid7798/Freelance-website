import 'server-only';

import { STUDIO_RELOAD_CODE, STUDIO_RELOAD_MESSAGE, STUDIO_WRITER_HEADER } from '../studioWriter';

function parseWriterVersion(value: string): number | null {
  if (!/^(0|[1-9]\d*)$/.test(value)) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? version : null;
}

/** The writer version a request declares; absent or malformed headers count as version 0. */
export function requestStudioWriterVersion(request: Request): number {
  return parseWriterVersion(request.headers.get(STUDIO_WRITER_HEADER) ?? '0') ?? 0;
}

export function studioWriterRejection(request: Request): Response | null {
  const minimum = minimumStudioWriterVersion();
  if (minimum === null) return Response.json({ error: 'Studio saving is temporarily unavailable. Please try again later.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const writer = parseWriterVersion(request.headers.get(STUDIO_WRITER_HEADER) ?? '0');
  if (writer !== null && writer >= minimum) return null;
  return Response.json({ code: STUDIO_RELOAD_CODE, message: STUDIO_RELOAD_MESSAGE, error: STUDIO_RELOAD_MESSAGE },
    { status: 426, headers: { 'Cache-Control': 'no-store' } });
}

export function minimumStudioWriterVersion(): number | null {
  return parseWriterVersion(process.env.MIN_WRITER_VERSION ?? '0');
}
