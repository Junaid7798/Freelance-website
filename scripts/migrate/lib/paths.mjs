import path from 'node:path';

export function resolveDataDir(dataDir) {
  return path.resolve(dataDir || path.join(process.cwd(), '.data'));
}

export function assertOutputPathOutsideData(outputPath, dataDir) {
  if (!outputPath) return;
  const resolvedOut = path.resolve(outputPath);
  const resolvedData = resolveDataDir(dataDir);
  const relative = path.relative(resolvedData, resolvedOut);
  const inside = relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
  if (inside) throw new Error('Checkpoint and report paths must live outside the data directory.');
}
