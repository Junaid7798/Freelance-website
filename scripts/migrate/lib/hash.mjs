import { createHash } from 'node:crypto';

export function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function digestRows(rows, keys) {
  const h = createHash('sha256');
  for (const row of rows) {
    for (const key of keys) h.update(String(row[key] ?? ''));
    h.update('\n');
  }
  return h.digest('hex');
}
