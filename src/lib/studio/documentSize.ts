import type { CreatorProfile } from '../types';
import type { RecoveryScope } from '../browserRecoveryScope';

const MAX_PROFILE_BYTES = 500_000;
const MAX_JSONB_BYTES = 512_000;
const MAX_REQUEST_BYTES = 512_000;

export interface DocumentSaveOptions {
  publish: boolean;
  revision: number;
  expectedRecoveryScope?: RecoveryScope;
  sourceHandle?: string;
}

interface DocumentSize {
  compactBytes: number;
  jsonbBytes: number;
  requestBytes: number;
}

function expandedNumberLength(token: string): number {
  const exponent = /^(-?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(token);
  if (!exponent) return token.length;
  const signLength = exponent[1].length;
  const digitCount = exponent[2].length + (exponent[3]?.length ?? 0);
  const decimalPosition = exponent[2].length + Number(exponent[4]);
  if (decimalPosition <= 0) return signLength + 2 - decimalPosition + digitCount;
  if (decimalPosition >= digitCount) return signLength + decimalPosition;
  return signLength + digitCount + 1;
}

function jsonbExtraBytes(json: string): number {
  let quoted = false;
  let escaped = false;
  let count = 0;
  for (let index = 0; index < json.length; index++) {
    const character = json[index];
    if (escaped) { escaped = false; continue; }
    if (quoted && character === '\\') { escaped = true; continue; }
    if (character === '"') { quoted = !quoted; continue; }
    if (quoted) continue;
    if (character === ':' || character === ',') count++;
    if (!/[-\d]/.test(character)) continue;
    let end = index + 1;
    while (end < json.length && /[\d.eE+-]/.test(json[end])) end++;
    const token = json.slice(index, end);
    count += expandedNumberLength(token) - token.length;
    index = end - 1;
  }
  return count;
}

export function documentSize(profile: CreatorProfile, options: DocumentSaveOptions = { publish: false, revision: 0 }): DocumentSize {
  const compact = JSON.stringify(profile);
  const encoder = new TextEncoder();
  const compactBytes = encoder.encode(compact).byteLength;
  return { compactBytes, jsonbBytes: compactBytes + jsonbExtraBytes(compact),
    requestBytes: encoder.encode(JSON.stringify({ profile, ...options })).byteLength };
}

export function assertDocumentSize(profile: CreatorProfile, options?: DocumentSaveOptions): void {
  const size = documentSize(profile, options);
  if (size.compactBytes <= MAX_PROFILE_BYTES && size.jsonbBytes <= MAX_JSONB_BYTES && size.requestBytes <= MAX_REQUEST_BYTES) return;
  throw new Error('This profile is too large to save. Your unsaved edits are kept. Shorten some content or remove unused blocks before trying again.');
}
