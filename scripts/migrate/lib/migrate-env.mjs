export function sqliteDataDir(argv) {
  const flag = argv.find((part) => part.startsWith('--data-dir='));
  if (flag) return flag.slice('--data-dir='.length);
  return process.env.FLOUGHT_DATA_DIR || `${process.cwd()}/.data`;
}

export function migrationApplyEnv() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const missing = [];
  if (!url) missing.push('SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL');
  if (!key) missing.push('SUPABASE_SECRET_KEY');
  if (missing.length) {
    return { ok: false, message: `Apply requires ${missing.join(' and ')}.` };
  }
  return { ok: true, url, key };
}

export function parseArgs(argv) {
  return {
    apply: argv.includes('--apply'),
    verifyOnly: argv.includes('--verify-only'),
    statePath: argv.find((part) => part.startsWith('--state='))?.slice('--state='.length) || null,
    dataDir: sqliteDataDir(argv),
  };
}
