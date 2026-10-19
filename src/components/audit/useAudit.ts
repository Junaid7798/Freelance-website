'use client';

import { useState } from 'react';
import type { AuditMetric, AuditReport } from '@/lib/types';
import { isRecord } from '@/lib/handles';

const AUDIT_TIMEOUT_MS = 50_000;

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

interface AuditState {
  loading: boolean;
  error: string;
  report: AuditReport | null;
  runAudit: (url: string) => Promise<void>;
}

export function useAudit(): AuditState {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [report, setReport] = useState<AuditReport | null>(null);
  const runAudit = async (url: string): Promise<void> => {
    if (loading) return;
    setReport(null);
    setError('');
    if (!url.trim()) {
      setError('Enter a bio URL to see its sample report.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/audit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }), signal: AbortSignal.timeout(AUDIT_TIMEOUT_MS),
      });
      const data: unknown = await response.json().catch((): never => {
        throw new Error('The audit service returned an invalid response. Please try again.');
      });
      if (!response.ok || !isRecord(data) || data.success !== true || !isAuditReport(data.report)) {
        throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'The sample report could not be prepared.');
      }
      setReport(data.report);
    } catch (failure: unknown) {
      setError(failure instanceof Error && failure.name === 'TimeoutError'
        ? 'The sample report took too long. Please try again.'
        : failure instanceof Error ? failure.message : 'Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, report, runAudit };
}
