import { ImageResponse } from 'next/og';

export const alt = 'Flought — Your world, well linked';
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
          padding: '72px 80px',
          background: '#FCFCF9',
          color: '#171B24',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              fontSize: 88,
              fontWeight: 650,
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            <svg width="76" height="76" viewBox="0 0 64 64" style={{ alignSelf: 'center', marginRight: 22 }}>
              <path fill="#171B24" d="M20 42A35 35 0 0 1 57 7A27 27 0 0 1 20 42Z" />
              <circle fill="#3155E7" cx="11.5" cy="52.5" r="7" />
            </svg>
            <span>Flought</span>
            <span style={{ color: '#3155E7' }}>.</span>
          </div>
          <p style={{ margin: 0, maxWidth: 720, fontSize: 34, lineHeight: 1.35, color: '#596173' }}>
            Your links, work, and ideas. One personal page, made yours.
          </p>
        </div>
        <div style={{ width: 120, height: 6, borderRadius: 999, background: '#3155E7' }} />
      </div>
    ),
    { ...size },
  );
}
