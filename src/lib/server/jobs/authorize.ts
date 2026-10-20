import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { HttpError } from '../http';

export function requireJobAuthorization(request: Request, variable: string): void {
  const secret = process.env[variable];
  if (!secret || secret.length < 32) throw new HttpError(503, 'This background task is unavailable.');
  const actual = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new HttpError(401, 'This task requires authorization.');
}
