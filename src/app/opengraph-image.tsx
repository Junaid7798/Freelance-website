import { ImageResponse } from 'next/og';

export const alt = 'Flought | Websites, AI Workflows & First-Version Software';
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
          background: '#070709',
          color: '#F4F3EE',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="42" height="42" viewBox="0 0 64 64" fill="none">
            <path fill="#FF5B1F" d="M5 41L10 28H44L39 41Z" />
            <path fill="#F4F3EE" d="M16 58V30C16 15 25 6 40 6H55L50 19H40C36 19 31 23 31 30V58Z" />
          </svg>
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.04em' }}>FLOUGHT</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 960 }}>
          <h1 style={{ margin: 0, fontSize: 64, lineHeight: 1.04, fontWeight: 600, letterSpacing: '-0.04em' }}>
            Websites and AI systems built to run without you.
          </h1>
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.4, color: '#B5B8C2' }}>
            Led by Junaid. Fast websites, quiet AI workflows, and first-version web apps for small businesses worldwide.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(244,243,238,0.16)', paddingTop: 24 }}>
          <span style={{ fontSize: 20, color: '#FF5B1F' }}>hello@flought.com</span>
          <span style={{ fontSize: 20, color: '#9397A3' }}>India, working worldwide</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
