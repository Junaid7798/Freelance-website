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
          background: '#08090C',
          color: '#F4F4F0',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
            <path fill="#6F8CFF" d="M5 41L10 28H44L39 41Z" />
            <path fill="#F4F4F0" d="M16 58V30C16 15 25 6 40 6H55L50 19H40C36 19 31 23 31 30V58Z" />
          </svg>
          <span style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.03em' }}>Flought</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 920 }}>
          <h1 style={{ margin: 0, fontSize: 60, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-0.03em' }}>
            Websites and AI automations that give small businesses their time back.
          </h1>
          <p style={{ margin: 0, fontSize: 26, lineHeight: 1.4, color: '#B5B9C6' }}>
            Serving small businesses in the US, UK, EU, and Australia.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: 96, height: 5, borderRadius: 999, background: '#6F8CFF' }} />
          <span style={{ fontSize: 20, color: '#8A90A2' }}>flought.com</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
