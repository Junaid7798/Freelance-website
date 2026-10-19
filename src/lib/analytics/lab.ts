import { isRecord } from '../handles';

export type AuditStrategy = 'mobile' | 'desktop';
export interface LabReport {
  source: 'pagespeed-lab'; targetUrl: string; finalUrl: string; analyzedAt: string;
  strategy: AuditStrategy; lighthouseVersion: string; performanceScore: number | null;
  metrics: { fcpMs: number | null; lcpMs: number | null; tbtMs: number | null; cls: number | null; speedIndexMs: number | null };
}

function nullableMetric(value: unknown): boolean {
  return value === null || typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function isLabReport(value: unknown): value is LabReport {
  if (!isRecord(value) || value.source !== 'pagespeed-lab' || !isRecord(value.metrics)
    || !['mobile', 'desktop'].includes(String(value.strategy)) || typeof value.targetUrl !== 'string'
    || typeof value.finalUrl !== 'string' || typeof value.analyzedAt !== 'string'
    || !Number.isFinite(Date.parse(value.analyzedAt)) || typeof value.lighthouseVersion !== 'string'
    || !nullableMetric(value.performanceScore) || Number(value.performanceScore) > 100) return false;
  const metrics = value.metrics;
  return ['fcpMs', 'lcpMs', 'tbtMs', 'cls', 'speedIndexMs'].every((key) => nullableMetric(metrics[key]));
}
