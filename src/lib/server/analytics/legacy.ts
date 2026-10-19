import { isRecord } from '../../handles';
import { isSafeUrl } from '../../urlSafety';

function pageUrl(value: unknown): URL | null {
  return isSafeUrl(value) && value.length <= 2048 ? new URL(value) : null;
}

export function legacyTrafficAcknowledgement(value: unknown, request: Request): Record<string, unknown> {
  const input = isRecord(value) ? value : {};
  const inbound = pageUrl(input.ref);
  const page = pageUrl(input.pageUrl) || pageUrl(request.headers.get('referer'));
  return { success: true, sample: true, persisted: false,
    note: 'Sample acknowledgement only. Events are not stored or included in analytics.',
    source: inbound?.hostname || 'direct', page: page ? page.origin + page.pathname : null };
}
