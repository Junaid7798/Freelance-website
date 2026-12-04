import { ImageResponse } from 'next/og';

export const alt = 'Flought | Websites and AI Automations for Small Businesses';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '72px 84px',
          background: '#F4F1EA',
          color: '#161513',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="42" height="42" viewBox="0 0 64 64" fill="none">
            <path fill="#B83B14" d="M5 41L10 28H44L39 41Z" />
            <path fill="#161513" d="M16 58V30C16 15 25 6 40 6H55L50 19H40C36 19 31 23 31 30V58Z" />
          </svg>
          <span style={{ fontSize: 34, fontWeight: 500, letterSpacing: '-0.02em' }}>Flought</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 940 }}>
          <h1 style={{ margin: 0, fontSize: 58, lineHeight: 1.08, fontWeight: 500, letterSpacing: '-0.02em' }}>
            When systems broke at 3 a.m., I was the person big companies called.
          </h1>
          <p style={{ margin: 0, fontSize: 25, lineHeight: 1.4, color: '#43403A', fontFamily: 'system-ui, sans-serif' }}>
            Now I build websites and AI automations for small businesses across the US, UK, EU, and Australia.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(22,21,19,0.2)', paddingTop: 24 }}>
          <span style={{ fontSize: 20, color: '#B83B14', fontFamily: 'system-ui, sans-serif' }}>hello@flought.com</span>
          <span style={{ fontSize: 20, color: '#615D55', fontFamily: 'system-ui, sans-serif' }}>India, working worldwide</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
