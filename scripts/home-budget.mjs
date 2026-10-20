/**
 * @param {{ totals?: { scripts?: { gzipBytes?: number } } }} baseline
 * @param {{ totals?: { scripts?: { gzipBytes?: number } } }} current
 * @param {number} [maxGrowthRatio]
 */
export function compareHomeScriptBudget(baseline, current, maxGrowthRatio = 0.05) {
  const base = baseline?.totals?.scripts?.gzipBytes;
  const next = current?.totals?.scripts?.gzipBytes;
  if (!Number.isFinite(base) || !Number.isFinite(next)) {
    return { ok: false, reason: 'missing gzipBytes', base, next, limit: null, growth: null };
  }
  const limit = Math.ceil(base * (1 + maxGrowthRatio));
  const growth = (next - base) / base;
  return {
    ok: next <= limit,
    reason: next <= limit ? 'within budget' : 'homepage script gzip over budget',
    base,
    next,
    limit,
    growth,
  };
}
