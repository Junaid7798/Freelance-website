import { NextRequest, NextResponse } from 'next/server';
import { AuditReport } from '@/lib/types';
import { clientAddress, HttpError, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { readAuditResponse, writeAuditResponse } from '@/lib/server/audit/responseCache';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    await assertRateLimit('audit:' + clientAddress(req), 15, 10 * 60 * 1000);
    const body: unknown = await readJson(req);
    const value = body && typeof body === 'object' && 'url' in body ? body.url : null;
    if (typeof value !== 'string' || !value.trim() || value.length > 2048) {
      return NextResponse.json({ success: false, error: 'Enter a supported bio URL.' }, { status: 400 });
    }
    const input = value.trim();
    let parsed: URL;
    try {
      parsed = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
      return NextResponse.json({ success: false, error: 'Enter a valid bio URL.' }, { status: 400 });
    }
    const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password
      || !['flought.com', 'linktr.ee', 'beacons.ai'].includes(hostname)) {
      return NextResponse.json({ success: false, error: 'Sample audits support linktr.ee, beacons.ai, and flought.com URLs.' }, { status: 400 });
    }
    if (process.env.FLOUGHT_AUDIT_ENABLED === 'true' && process.env.GOOGLE_PAGESPEED_API_KEY?.trim()) {
      const { measurePageSpeed } = await import('@/lib/server/audit/pagespeed');
      const { pageSpeedKey, auditTarget } = await import('@/lib/server/audit/policy');
      const target = auditTarget(input);
      const cacheKey = target + ':mobile';
      const cached = readAuditResponse(cacheKey);
      if (cached) return NextResponse.json(cached);
      const lab = await measurePageSpeed(target, 'mobile', pageSpeedKey());
      const score = lab.performanceScore ?? 0;
      const grade = score > 85 ? 'A' : score > 70 ? 'B' : score > 50 ? 'C' : 'F';
      const status = score > 85 ? 'optimal' : score > 60 ? 'warning' : 'critical';
      const payload = {
        success: true, sample: false, note: 'PageSpeed lab measurement for mobile.',
        report: {
          targetUrl: lab.finalUrl, analyzedAt: lab.analyzedAt, overallScore: score, ttfbMs: lab.metrics.fcpMs ?? 0,
          payloadKb: 0, iabDropRisk: 0,
          metrics: {
            mobileSpeed: { title: 'Mobile speed', score, grade, status, details: 'Performance score from the PageSpeed lab.', recommendation: 'Improve the largest contentful paint and blocking time on this page.' },
            iabDeepLinking: { title: 'In-app browser handoff', score: 0, grade: 'F', status: 'warning', details: 'PageSpeed does not measure in-app browser handoff.', recommendation: 'Check supported app links on a phone.' },
            visualHierarchy: { title: 'Visual hierarchy', score: 0, grade: 'F', status: 'warning', details: 'PageSpeed does not score visual hierarchy.', recommendation: 'Review the page on a small screen.' },
          },
          detectedTraps: [],
        },
      };
      writeAuditResponse(cacheKey, payload);
      return NextResponse.json(payload);
    }
    const isFlought = hostname === 'flought.com';
    const isLinktree = hostname === 'linktr.ee';
    const isBeacons = hostname === 'beacons.ai';

    // Fixed examples from the research document; this handler takes no measurements.
    let ttfbMs = 380;
    let payloadKb = 1420;
    let iabDropRisk = 68;
    let speedScore = 48;
    let iabScore = 42;
    let visualScore = 65;

    if (isFlought) {
      ttfbMs = 18;
      payloadKb = 84;
      iabDropRisk = 4;
      speedScore = 99;
      iabScore = 98;
      visualScore = 96;
    } else if (isLinktree) {
      ttfbMs = 420;
      payloadKb = 1680;
      iabDropRisk = 72;
      speedScore = 44;
      iabScore = 38;
      visualScore = 60;
    } else if (isBeacons) {
      ttfbMs = 340;
      payloadKb = 1290;
      iabDropRisk = 64;
      speedScore = 52;
      iabScore = 45;
      visualScore = 70;
    }

    const overallScore = Math.round((speedScore * 0.35) + (iabScore * 0.45) + (visualScore * 0.20));

    const report: AuditReport = {
      targetUrl: parsed.toString(),
      analyzedAt: new Date().toISOString(),
      overallScore: overallScore,
      ttfbMs: ttfbMs,
      payloadKb: payloadKb,
      iabDropRisk: iabDropRisk,
      metrics: {
        mobileSpeed: {
          title: 'Mobile Load Performance',
          score: speedScore,
          grade: speedScore > 85 ? 'A' : speedScore > 70 ? 'B' : speedScore > 50 ? 'C' : 'F',
          status: speedScore > 85 ? 'optimal' : speedScore > 60 ? 'warning' : 'critical',
          details: `Sample model: ${payloadKb} kB payload and ${ttfbMs}ms TTFB. These are illustrative values.`,
          recommendation: isFlought
            ? 'Keep the public page small, and measure load performance on real mobile connections.'
            : 'Measure your current page payload and loading time before choosing what to optimize.'
        },
        iabDeepLinking: {
          title: 'In-App Browser Deep Linking',
          score: iabScore,
          grade: iabScore > 85 ? 'A' : iabScore > 70 ? 'B' : iabScore > 50 ? 'C' : 'F',
          status: iabScore > 85 ? 'optimal' : iabScore > 60 ? 'warning' : 'critical',
          details: `${iabDropRisk}% illustrative risk in this sample model; actual visitor drop-off was not measured.`,
          recommendation: isFlought
            ? 'Test supported app handoffs with a web fallback on the devices your audience uses.'
            : 'Check whether key destinations require visitors to sign in again inside an in-app browser.'
        },
        visualHierarchy: {
          title: 'Visual Hierarchy & Conversion',
          score: visualScore,
          grade: visualScore > 85 ? 'A' : visualScore > 70 ? 'B' : visualScore > 50 ? 'C' : 'F',
          status: visualScore > 85 ? 'optimal' : visualScore > 60 ? 'warning' : 'critical',
          details: 'Example presentation score. This URL’s layout and contrast have not been inspected.',
          recommendation: isFlought
            ? 'Use a clear type scale and prioritize the actions your visitors need.'
            : 'Review visual hierarchy, readable labels, and contrast on a small screen.'
        }
      },
      detectedTraps: isFlought ? [] : [
        {
          url: 'https://open.spotify.com/album/32...',
          targetService: 'Spotify',
          issue: 'Example risk: an in-app browser can require a separate Spotify login.',
          solution: 'Supported Spotify links can attempt an app handoff and retain a web fallback.'
        },
        {
          url: 'https://youtube.com/watch?v=...',
          targetService: 'YouTube',
          issue: 'Example risk: playback behavior can differ inside an in-app browser.',
          solution: 'Test the supported video handoff and web fallback on a real device.'
        },
        {
          url: 'https://instagram.com/creator',
          targetService: 'Instagram',
          issue: 'Example risk: a profile can open in an embedded web browser.',
          solution: 'Supported profile links can attempt the Instagram app; post links keep their web URL.'
        }
      ]
    };

    return NextResponse.json({
      success: true,
      sample: true,
      note: 'Illustrative sample scores. This endpoint does not fetch, inspect, or measure the URL.',
      report,
    });
  } catch (error) {
    const message = error instanceof HttpError ? error.message : 'The sample audit could not be prepared. Check the request and try again.';
    return NextResponse.json({ success: false, error: message }, { status: error instanceof HttpError ? error.status : 400 });
  }
}
