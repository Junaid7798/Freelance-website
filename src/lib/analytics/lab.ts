export type AuditStrategy = 'mobile' | 'desktop';
export interface LabReport {
  source: 'pagespeed-lab'; targetUrl: string; finalUrl: string; analyzedAt: string;
  strategy: AuditStrategy; lighthouseVersion: string; performanceScore: number | null;
  metrics: { fcpMs: number | null; lcpMs: number | null; tbtMs: number | null; cls: number | null; speedIndexMs: number | null };
}

