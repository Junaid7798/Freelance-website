import type { AnalyticsSummary } from './types';

export const MOCK_ANALYTICS: AnalyticsSummary = {
  period: '7d',
  totalViews: 14280,
  totalClicks: 6420,
  ctr: 44.9,
  iabSharePercent: 93.4,
  dailyRollups: [
    { statDate: 'Oct 12', views: 1820, clicks: 810, ctr: 44.5 },
    { statDate: 'Oct 13', views: 1950, clicks: 902, ctr: 46.2 },
    { statDate: 'Oct 14', views: 2310, clicks: 1040, ctr: 45.0 },
    { statDate: 'Oct 15', views: 1740, clicks: 760, ctr: 43.6 },
    { statDate: 'Oct 16', views: 2480, clicks: 1150, ctr: 46.3 },
    { statDate: 'Oct 17', views: 2190, clicks: 980, ctr: 44.7 },
    { statDate: 'Oct 18', views: 1790, clicks: 778, ctr: 43.4 }
  ],
  referrers: [
    { source: 'Instagram In-App Browser', clicks: 3840, percentage: 59.8, isIAB: true },
    { source: 'TikTok WebView', clicks: 1420, percentage: 22.1, isIAB: true },
    { source: 'YouTube App Browser', clicks: 740, percentage: 11.5, isIAB: true },
    { source: 'Direct / External Mobile Safari', clicks: 420, percentage: 6.6, isIAB: false }
  ],
  deviceBreakdown: {
    mobile: 94.2,
    desktop: 4.6,
    tablet: 1.2
  },
  geoBreakdown: [
    { country: 'United States', code: 'US', views: 6280, percentage: 44.0 },
    { country: 'United Kingdom', code: 'GB', views: 2570, percentage: 18.0 },
    { country: 'Germany', code: 'DE', views: 1710, percentage: 12.0 },
    { country: 'France', code: 'FR', views: 1285, percentage: 9.0 },
    { country: 'Japan', code: 'JP', views: 1000, percentage: 7.0 },
    { country: 'Other Global', code: 'WW', views: 1435, percentage: 10.0 }
  ],
  topLinks: [
    {
      id: 'l1',
      title: 'Nightcall (2026 Hyper-Remaster)',
      url: 'https://open.spotify.com/track/0V0h1v8mR1fRkQ',
      clicks: 2980,
      ctr: 56.4,
      deepLinkHandoffPercent: 98.2
    },
    {
      id: 'l2',
      title: 'Red Rocks Amphitheatre Tickets',
      url: 'https://axs.com/events/12345',
      clicks: 1640,
      ctr: 31.0,
      deepLinkHandoffPercent: 92.5
    },
    {
      id: 'l3',
      title: 'VIP Concierge WhatsApp',
      url: 'https://wa.me/33612345678',
      clicks: 920,
      ctr: 17.4,
      deepLinkHandoffPercent: 99.4
    },
    {
      id: 'l4',
      title: 'Limited Heavy Vinyl Pressing',
      url: 'https://bandcamp.com',
      clicks: 880,
      ctr: 16.6,
      deepLinkHandoffPercent: 88.0
    }
  ]
};
