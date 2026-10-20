export interface BreakdownSlice {
  label: string;
  count: number;
}

export interface TrafficBreakdown {
  browsers: BreakdownSlice[];
  devices: BreakdownSlice[];
  countries: BreakdownSlice[];
}

type BreakdownRow = { dimension: string; label: string; count: number };

function byCountThenLabel(left: BreakdownSlice, right: BreakdownSlice): number {
  if (left.count !== right.count) return right.count - left.count;
  return left.label < right.label ? -1 : left.label > right.label ? 1 : 0;
}

export function partitionTrafficBreakdown(rows: BreakdownRow[]): TrafficBreakdown {
  const buckets: Record<'browser' | 'device' | 'country', BreakdownSlice[]> = {
    browser: [],
    device: [],
    country: [],
  };
  for (const row of rows) {
    const key = row.dimension as keyof typeof buckets;
    if (!(key in buckets)) continue;
    buckets[key].push({ label: String(row.label), count: Number(row.count) });
  }
  for (const bucket of Object.values(buckets)) bucket.sort(byCountThenLabel);
  return { browsers: buckets.browser, devices: buckets.device, countries: buckets.country };
}

export const TRAFFIC_BREAKDOWN_LIMIT = 12;

// Mirrors the Supabase read function: 12 rows per dimension, ties by label in binary collation (`collate "C"` there).
export const SQLITE_TRAFFIC_BREAKDOWN_SQL = `
WITH filtered AS (
  SELECT browser, device, country
  FROM traffic_events
  WHERE username = ? AND created_at >= ?
)
SELECT * FROM (
  SELECT 'browser' AS dimension, browser AS label, COUNT(*) AS count FROM filtered WHERE browser IS NOT NULL
    GROUP BY browser ORDER BY COUNT(*) DESC, browser COLLATE BINARY LIMIT ${TRAFFIC_BREAKDOWN_LIMIT}
) UNION ALL
SELECT * FROM (
  SELECT 'device' AS dimension, device AS label, COUNT(*) AS count FROM filtered WHERE device IS NOT NULL
    GROUP BY device ORDER BY COUNT(*) DESC, device COLLATE BINARY LIMIT ${TRAFFIC_BREAKDOWN_LIMIT}
) UNION ALL
SELECT * FROM (
  SELECT 'country' AS dimension, country AS label, COUNT(*) AS count FROM filtered WHERE country IS NOT NULL
    GROUP BY country ORDER BY COUNT(*) DESC, country COLLATE BINARY LIMIT ${TRAFFIC_BREAKDOWN_LIMIT}
)`;
