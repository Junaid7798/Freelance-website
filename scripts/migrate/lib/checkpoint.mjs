import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export function loadCheckpoint(statePath) {
  if (!statePath) return { version: 1, profileIds: {}, completed: [] };
  try {
    const parsed = JSON.parse(readFileSync(statePath, 'utf8'));
    return {
      version: 1,
      profileIds: parsed.profileIds && typeof parsed.profileIds === 'object' ? parsed.profileIds : {},
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      digests: parsed.digests && typeof parsed.digests === 'object' ? parsed.digests : {},
    };
  } catch {
    return { version: 1, profileIds: {}, completed: [] };
  }
}

export function saveCheckpoint(statePath, checkpoint) {
  if (!statePath) throw new Error('Pass --state outside .data/ for resumable migration checkpoints.');
  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, `${JSON.stringify(checkpoint, null, 2)}\n`, 'utf8');
}

export function markPhase(checkpoint, phase) {
  if (!checkpoint.completed.includes(phase)) checkpoint.completed.push(phase);
}
