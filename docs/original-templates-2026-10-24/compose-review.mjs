import sharp from 'sharp';

const directory = 'docs/original-templates-2026-10-24/captures';
const columns = ['frame', 'sound', 'journal', 'table'];
const tileWidth = 360;
const imageHeight = 1120;
const gap = 20;
const headingHeight = 56;
for (const state of ['finished', 'minimum', 'creator']) {
  const layers = [];
  for (const [index, template] of columns.entries()) {
    const input = `${directory}/${template}-${state}-375.jpg`;
    const metadata = await sharp(input).metadata();
    const image = await sharp(input).extract({ left: 0, top: 0, width: Math.min(tileWidth, metadata.width), height: Math.min(imageHeight, metadata.height) })
      .extend({ bottom: Math.max(0, imageHeight - metadata.height), background: '#FCFCF9' }).toBuffer();
    layers.push({ input: image, left: gap + index * (tileWidth + gap), top: headingHeight });
    const title = `<svg width="360" height="56"><text x="0" y="34" font-family="Arial,sans-serif" font-size="22" fill="#171B24">${template[0].toUpperCase() + template.slice(1)}</text></svg>`;
    layers.push({ input: Buffer.from(title), left: gap + index * (tileWidth + gap), top: 0 });
  }
  await sharp({ create: { width: gap + columns.length * (tileWidth + gap), height: imageHeight + headingHeight + gap, channels: 3, background: '#FCFCF9' } })
    .composite(layers).webp({ quality: 88 }).toFile(`${directory}/review-${state}.webp`);
}
