function parseHex(hex: string): [number, number, number] | null {
  let h = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3,4}$/.test(h)) h = [...h.slice(0, 3)].map((digit) => digit + digit).join('');
  if (/^[0-9a-fA-F]{8}$/.test(h)) h = h.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function colorChannels(color: string, background: string): [number, number, number] {
  const base = parseHex(background) || [9, 9, 11];
  const blend = (channels: number[], alpha: number): [number, number, number] => channels.map((value, index) => value * alpha + base[index] * (1 - alpha)) as [number, number, number];
  const hex = parseHex(color);
  if (hex) {
    const raw = color.trim().replace('#', '');
    const alpha = raw.length === 4 ? Number.parseInt(raw[3] + raw[3], 16) / 255 : raw.length === 8 ? Number.parseInt(raw.slice(6), 16) / 255 : 1;
    return blend(hex, alpha);
  }
  const match = /^rgba?\(([^)]+)\)$/.exec(color);
  const parts = match?.[1].split(',').map((part) => part.trim());
  if (!parts || parts.length < 3) return base;
  const alpha = parts[3] == null ? 1 : Math.min(1, Math.max(0, Number.parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1)));
  const channels = parts.slice(0, 3).map((part) => {
    const value = Number.parseFloat(part) * (part.endsWith('%') ? 2.55 : 1);
    return Math.min(255, Math.max(0, value));
  });
  return blend(channels, alpha);
}

function luminance(rgb: [number, number, number]): number {
  const linear = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastInk(color: string, background = '#09090b'): string {
  const value = luminance(colorChannels(color, background));
  const darkContrast = (value + 0.05) / (relativeLuminance('#18181b') + 0.05);
  const lightContrast = 1.05 / (value + 0.05);
  if (darkContrast < 4.5 && lightContrast < 4.5) return '#09090b';
  return darkContrast >= lightContrast ? '#18181b' : '#ffffff';
}

export function relativeLuminance(hex: string): number {
  return luminance(colorChannels(hex, '#09090b'));
}
