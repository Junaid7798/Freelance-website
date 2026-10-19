export interface AuditMetric {
  title: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'F';
  status: 'optimal' | 'warning' | 'critical';
  details: string;
  recommendation: string;
}

export interface AuditReport {
  targetUrl: string;
  analyzedAt: string;
  overallScore: number;
  ttfbMs: number;
  payloadKb: number;
  iabDropRisk: number; // percentage
  metrics: {
    mobileSpeed: AuditMetric;
    iabDeepLinking: AuditMetric;
    visualHierarchy: AuditMetric;
  };
  detectedTraps: {
    url: string;
    targetService: string;
    issue: string;
    solution: string;
  }[];
}

export interface DailyRollup {
  statDate: string;
  views: number;
  clicks: number;
  ctr: number;
}

export interface ReferrerData {
  source: string;
  clicks: number;
  percentage: number;
  isIAB: boolean;
}

export interface AnalyticsSummary {
  period: '24h' | '7d' | '30d';
  totalViews: number;
  totalClicks: number;
  ctr: number;
  iabSharePercent: number;
  dailyRollups: DailyRollup[];
  referrers: ReferrerData[];
  deviceBreakdown: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  geoBreakdown?: {
    country: string;
    code: string;
    views: number;
    percentage: number;
  }[];
  topLinks: {
    id: string;
    title: string;
    url: string;
    clicks: number;
    ctr: number;
    deepLinkHandoffPercent: number;
  }[];
}
