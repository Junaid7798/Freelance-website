import { isRecord } from '../../handles';
import { isLabReport } from '../../analytics/lab';
import { toJson } from '../supabase/databaseTypes';
import { analyticsAccountStore, analyticsStore } from '../analytics/store';
import { HttpError } from '../http';
import type { AuditJobsStore } from './jobs';

export async function auditJobsStore(userId: string): Promise<AuditJobsStore> {
  const account = await analyticsAccountStore();
  const service = analyticsStore(true);
  return {
    reserve: async (target, strategy) => {
      const value = await account.call('account_reserve_audit', { p_target: target, p_strategy: strategy });
      if (!isRecord(value) || typeof value.id !== 'string' || !(value.report === null || isLabReport(value.report))) throw new HttpError(503, 'The audit reservation could not be confirmed.');
      return { id: value.id, report: value.report };
    },
    finish: async (id, report) => { await service.call('finish_audit_run', { p_id: id, p_user_id: userId, p_report: report ? toJson(report) : null }); },
  };
}
