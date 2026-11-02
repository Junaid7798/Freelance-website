export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_SOURCE_BYTES = 30 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1920;
export const OUTPUT_QUALITY = 0.85;
// Files at or under this size and within the edge limit are uploaded untouched.
export const KEEP_ORIGINAL_BYTES = 800 * 1024;
export const DECODE_ERROR = 'The source image cannot be decoded.';
const OPAQUE_ALPHA = 255;
const ALPHA_STRIDE = 4;

export interface ImageFacts { width: number; height: number; bytes: number; type: string; maxEdge?: number; }
export interface ImagePlan { reencode: boolean; width: number; height: number; }

export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (!(longest > maxEdge)) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Decides whether an image needs re-encoding; never upscales, and animated GIFs are never re-encoded. */
export function planImage({ width, height, bytes, type, maxEdge = MAX_IMAGE_EDGE }: Readonly<ImageFacts>): ImagePlan {
  const fitted = fitWithin(width, height, maxEdge);
  if (type === 'image/gif') return { reencode: false, width, height };
  const resized = fitted.width !== width || fitted.height !== height;
  return { reencode: resized || bytes > KEEP_ORIGINAL_BYTES, ...fitted };
}

export function hasTransparency(pixels: ArrayLike<number>): boolean {
  for (let index = ALPHA_STRIDE - 1; index < pixels.length; index += ALPHA_STRIDE) if (pixels[index] < OPAQUE_ALPHA) return true;
  return false;
}

/** PNG is kept only for real transparency; opaque pictures go to WebP. Only PNG and WebP can carry transparency. */
export function outputType(type: string, transparent: boolean): 'image/png' | 'image/webp' {
  if (transparent) return type === 'image/webp' ? 'image/webp' : 'image/png';
  return 'image/webp';
}

/** A re-encode that did not resize is only worth uploading when it is actually smaller. */
export function keepReencoded(originalBytes: number, encodedBytes: number, resized: boolean): boolean {
  return encodedBytes > 0 && (resized || encodedBytes < originalBytes);
}

export function outputName(name: string, type: string): string {
  const base = name.replace(/\.[^./\\]+$/, '') || 'image';
  const extension = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' }[type] ?? 'jpg';
  return `${base}.${extension}`;
}

export function megabytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export function sizeError(bytes: number, limit: number): string {
  return bytes > limit ? `This image is over ${megabytes(limit)}. Choose a smaller image.` : '';
}

interface DecodedImage { source: CanvasImageSource; width: number; height: number; release: () => void; }

async function decodeWithElement(file: Blob): Promise<DecodedImage> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try { await image.decode(); }
  catch { URL.revokeObjectURL(url); throw new Error(DECODE_ERROR); }
  return { source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
}

/** Decodes with EXIF orientation applied. Throws DECODE_ERROR when the file is not a decodable image. */
export async function decodeImage(file: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch { /* fall through to the element decoder */ }
  }
  const decoded = await decodeWithElement(file);
  if (!decoded.width || !decoded.height) { decoded.release(); throw new Error(DECODE_ERROR); }
  return decoded;
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, type, OUTPUT_QUALITY));
}

async function encode(canvas: HTMLCanvasElement, type: 'image/png' | 'image/webp', transparent: boolean): Promise<Blob | null> {
  const blob = await toBlob(canvas, type);
  if (blob?.type === type || transparent) return blob;
  // Browsers without WebP encoding silently return PNG for an opaque picture.
  return toBlob(canvas, 'image/jpeg');
}

async function reencode(file: File, decoded: DecodedImage, plan: ImagePlan): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = plan.width;
  canvas.height = plan.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return file;
  context.drawImage(decoded.source, 0, 0, plan.width, plan.height);
  const canHaveAlpha = file.type === 'image/png' || file.type === 'image/webp';
  const transparent = canHaveAlpha && hasTransparency(context.getImageData(0, 0, plan.width, plan.height).data);
  const blob = await encode(canvas, outputType(file.type, transparent), transparent);
  const resized = plan.width !== decoded.width || plan.height !== decoded.height;
  if (!blob || !keepReencoded(file.size, blob.size, resized)) return file;
  return new File([blob], outputName(file.name, blob.type), { type: blob.type });
}

/** Rejects files that cannot be decoded, so a bad file is refused as soon as it is chosen. */
export async function checkDecodable(file: File): Promise<void> {
  const oversize = sizeError(file.size, MAX_SOURCE_BYTES);
  if (oversize) throw new Error(oversize);
  (await decodeImage(file)).release();
}

/**
 * Downscales and re-encodes a picture before upload. The upload cap applies to the result, not the original.
 * A picture that decodes but cannot be re-encoded falls back to the original file.
 */
export async function prepareImage(file: File, maxEdge = MAX_IMAGE_EDGE): Promise<File> {
  const oversize = sizeError(file.size, MAX_SOURCE_BYTES);
  if (oversize) throw new Error(oversize);
  const decoded = await decodeImage(file);
  let result = file;
  try {
    const plan = planImage({ width: decoded.width, height: decoded.height, bytes: file.size, type: file.type, maxEdge });
    if (plan.reencode) result = await reencode(file, decoded, plan);
  } catch { result = file; }
  finally { decoded.release(); }
  const tooBig = sizeError(result.size, MAX_UPLOAD_BYTES);
  if (tooBig) throw new Error(tooBig);
  return result;
}
