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
          background: '#FAFAF6',
          color: '#20251F',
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
            <span>Flought</span>
            <span style={{ color: '#E6B64A' }}>.</span>
          </div>
          <p style={{ margin: 0, maxWidth: 720, fontSize: 34, lineHeight: 1.35, color: '#62665E' }}>
            Your world, well linked. Make a personal page that feels like you.
          </p>
        </div>
        <div style={{ width: 120, height: 6, borderRadius: 999, background: '#E6B64A' }} />
      </div>
    ),
    { ...size },
  );
}
