import { isRecord } from '../handles';

export class AuthRequestError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfterSeconds: number | null = null) { super(message); }
}

/** "Try again in about 14 minutes." Built from the Retry-After header so people know how long a limit lasts. */
export function retryAfterSentence(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  if (seconds < 60) return 'Try again in less than a minute.';
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? 'Try again in about a minute.' : `Try again in about ${minutes} minutes.`;
}

function readRetryAfter(response: Response): number | null {
  const value = Number(response.headers?.get?.('Retry-After'));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

/** Turns a failed auth response into one error with a specific message, adding the wait time for rate limits. */
export function authRequestError(response: Response, data: unknown, fallback: string): AuthRequestError {
  const raw = isRecord(data) && typeof data.error === 'string' ? data.error : fallback;
  const retryAfter = response.status === 429 ? readRetryAfter(response) : null;
  if (retryAfter === null) return new AuthRequestError(raw, response.status);
  const base = withoutWaitSentence(raw);
  return new AuthRequestError(`${base} ${retryAfterSentence(retryAfter)}`.trim(), response.status, retryAfter);
}

/** Removes a trailing 'Please wait ...' sentence without a backtracking pattern. */
function withoutWaitSentence(message: string): string {
  const start = message.toLowerCase().indexOf('please wait');
  if (start === -1) return message.trim();
  const end = message.indexOf('.', start);
  return (message.slice(0, start) + (end === -1 ? '' : message.slice(end + 1))).trim();
}
