import type { AuditMetric, AuditReport } from '@/lib/types';
import { isRecord } from '@/lib/handles';

function isMetric(value: unknown): value is AuditMetric {
  return isRecord(value) && typeof value.title === 'string' && typeof value.score === 'number' && Number.isFinite(value.score)
    && ['A', 'B', 'C', 'F'].includes(String(value.grade))
    && ['optimal', 'warning', 'critical'].includes(String(value.status))
    && typeof value.details === 'string' && typeof value.recommendation === 'string';
}

function isAuditReport(value: unknown): value is AuditReport {
  if (!isRecord(value) || !isRecord(value.metrics)) return false;
  return typeof value.targetUrl === 'string' && typeof value.analyzedAt === 'string'
    && ['overallScore', 'ttfbMs', 'payloadKb', 'iabDropRisk'].every((key) => typeof value[key] === 'number' && Number.isFinite(value[key]))
    && isMetric(value.metrics.mobileSpeed) && isMetric(value.metrics.iabDeepLinking)
    && isMetric(value.metrics.visualHierarchy) && Array.isArray(value.detectedTraps)
    && value.detectedTraps.every((trap: unknown) => isRecord(trap)
      && ['url', 'targetService', 'issue', 'solution'].every((key) => typeof trap[key] === 'string'));
}

export interface ParsedAuditResponse {
  report: AuditReport;
  sample: boolean;
  note: string;
}

export function parseAuditResponse(data: unknown): ParsedAuditResponse | null {
  if (!isRecord(data) || data.success !== true || !isAuditReport(data.report)) return null;
  const sample = data.sample !== false;
  const note = typeof data.note === 'string' ? data.note : '';
  return { report: data.report, sample, note };
}
