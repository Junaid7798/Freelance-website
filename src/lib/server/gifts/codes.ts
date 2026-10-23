import { HttpError } from '../http';
import type { AccountUser } from '../../auth/types';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE = /^FL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

export function giftCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const body = [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]).join('');
  return `FL-${body.slice(0, 4)}-${body.slice(4)}`;
}

export function giftCodes(count: number): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 20) throw new HttpError(400, 'Create between 1 and 20 codes at a time.');
  const codes = new Set<string>();
  while (codes.size < count) codes.add(giftCode());
  return [...codes];
}

export function normalizeGiftCode(input: unknown): string {
  const compact = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const code = compact.length === 10 ? `FL-${compact.slice(2, 6)}-${compact.slice(6)}` : '';
  if (!CODE.test(code)) throw new HttpError(400, 'Enter the code as FL-XXXX-XXXX.');
  return code;
}

export function assertAdmin(user: AccountUser): void {
  // Sign-up marks every address confirmed, so an email match is not proof of ownership; match the account id.
  const allow = (process.env.FLOUGHT_ADMIN_USER_IDS || '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
  if (!allow.includes(user.id.trim().toLowerCase())) throw new HttpError(403, 'This account cannot open the admin panel.');
}
