const MIN_CONTRAST = 4.5;

function luminance(color: string): number | null {
  const hex = color.replace(/^#/, '');
  if (!/^[a-f\d]{6}$/i.test(hex)) return null;
  const channels = [0, 2, 4].map(offset => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastWarning(text: string, background: string, label: string): string | null {
  const first = luminance(text);
  const second = luminance(background);
  if (first === null || second === null) return null;
  const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  return ratio < MIN_CONTRAST ? `${label} contrast is ${ratio.toFixed(1)}:1. Use a lighter or darker color to reach 4.5:1.` : null;
}
