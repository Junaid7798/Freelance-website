import type { AuditStrategy, LabReport } from '../../analytics/lab';

export interface AuditReservation { id: string; report: LabReport | null }
export interface AuditJobsStore {
  reserve(target: string, strategy: AuditStrategy): Promise<AuditReservation>;
  finish(id: string, report: LabReport | null): Promise<void>;
}
export interface AuditResult { id: string; cached: boolean; report: LabReport }

export async function runLabAudit(target: string, strategy: AuditStrategy, store: AuditJobsStore,
  measure: (target: string, strategy: AuditStrategy) => Promise<LabReport>): Promise<AuditResult> {
  const reservation = await store.reserve(target, strategy);
  if (reservation.report) return { id: reservation.id, cached: true, report: reservation.report };
  try {
    const report = await measure(target, strategy);
    await store.finish(reservation.id, report);
    return { id: reservation.id, cached: false, report };
  } catch (error: unknown) {
    await store.finish(reservation.id, null);
    throw error;
  }
}
