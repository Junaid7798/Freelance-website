/**
 * Reads a small RGBA sample of a picture in the browser, for Palette from photo. It never throws: a picture that cannot be read
 * (another site's image, a failed download, a browser without canvas) comes back as a message the Colour section can show.
 */

export type PhotoPixels = { ok: true; data: Uint8ClampedArray; width: number; height: number } | { ok: false; message: string };

const SAMPLE = 64;
const TIMEOUT_MS = 12000;

const CROSS_SITE = "We couldn't read this picture's colours because it is hosted on another site. Upload it to Flought and try again.";
const FAILED = "We couldn't open this picture. Check that it still loads, or choose the other one.";

type Source = ImageBitmap | HTMLImageElement;

function sample(source: Source, width: number, height: number): PhotoPixels {
  const scale = Math.min(1, SAMPLE / Math.max(width, height, 1));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return { ok: false, message: FAILED };
  context.drawImage(source, 0, 0, w, h);
  // A cross-site picture taints the canvas and this read throws a SecurityError.
  try { return { ok: true, data: context.getImageData(0, 0, w, h).data, width: w, height: h }; } catch { return { ok: false, message: CROSS_SITE }; }
}

function loadImage(url: string, crossOrigin: boolean): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

async function viaBlob(url: string, signal: AbortSignal): Promise<PhotoPixels | null> {
  try {
    const response = await fetch(url, { credentials: 'same-origin', signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    // createImageBitmap cannot decode every format (an SVG, for one), so an object URL is the second try.
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob);
        try { return sample(bitmap, bitmap.width, bitmap.height); } finally { bitmap.close(); }
      } catch { /* fall through to the object URL */ }
    }
    const objectUrl = URL.createObjectURL(blob);
    try {
      const image = await loadImage(objectUrl, false);
      return image ? sample(image, image.naturalWidth, image.naturalHeight) : null;
    } finally { URL.revokeObjectURL(objectUrl); }
  } catch { return null; }
}

export async function readPhotoPixels(url: string): Promise<PhotoPixels> {
  try {
    if (typeof document === 'undefined') return { ok: false, message: FAILED };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      // A picture on this site reads cleanly through fetch, whatever headers the media route sends.
      const fetched = await viaBlob(url, controller.signal);
      if (fetched?.ok) return fetched;
      // Otherwise let the browser try it as a CORS image; a host that sends no CORS headers fails here and the message says so.
      const image = await loadImage(url, true);
      if (!image) return { ok: false, message: fetched && !fetched.ok ? fetched.message : /^(https?:)?\/\//i.test(url) ? CROSS_SITE : FAILED };
      return sample(image, image.naturalWidth, image.naturalHeight);
    } finally { clearTimeout(timer); }
  } catch { return { ok: false, message: FAILED }; }
}
