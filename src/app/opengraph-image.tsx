import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Flought — Your world, well linked';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
const logoSvg = readFileSync(join(process.cwd(), 'public/assets/brand/flought-lockup.svg'), 'utf8');
const logoViewBox = logoSvg.match(/viewBox="([^"]+)"/)?.[1];
const logoPaths = Array.from(logoSvg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g), ([, fill, d]) => ({ fill, d }));

if (!logoViewBox || logoPaths.length !== 3) throw new Error('Flought lockup SVG is missing its view box or paths.');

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
          <svg width="420" height="104" viewBox={logoViewBox} role="img" aria-label="Flought">
            {logoPaths.map((path, index) => <path key={index} fill={path.fill} d={path.d} />)}
          </svg>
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
