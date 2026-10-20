'use client';

import { useState } from 'react';
import type { AuditReport } from '@/lib/types';
import { isRecord } from '@/lib/handles';
import { parseAuditResponse } from './auditResponse';

const AUDIT_TIMEOUT_MS = 50_000;

interface AuditState {
  loading: boolean;
  error: string;
  report: AuditReport | null;
  sample: boolean;
  note: string;
  runAudit: (url: string) => Promise<void>;
}

export function useAudit(): AuditState {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [report, setReport] = useState<AuditReport | null>(null);
  const [sample, setSample] = useState<boolean>(true);
  const [note, setNote] = useState<string>('');
  const runAudit = async (url: string): Promise<void> => {
    if (loading) return;
    setReport(null);
    setError('');
    setNote('');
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
      const parsed = parseAuditResponse(data);
      if (!response.ok || !parsed) {
        throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'The sample report could not be prepared.');
      }
      setReport(parsed.report);
      setSample(parsed.sample);
      setNote(parsed.note);
    } catch (failure: unknown) {
      setError(failure instanceof Error && failure.name === 'TimeoutError'
        ? 'The sample report took too long. Please try again.'
        : failure instanceof Error ? failure.message : 'Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, report, sample, note, runAudit };
}
