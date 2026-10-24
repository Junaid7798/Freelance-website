const AVATAR_SIZE = 640;
const MAX_ZOOM = 3;
const PERCENT = 100;

interface CropBounds { x: number; y: number; size: number; }

export function getCropBounds(width: number, height: number, zoom: number, horizontal: number, vertical: number, aspect = 1): CropBounds {
  if (![width, height, zoom, horizontal, vertical].every(Number.isFinite) || width <= 0 || height <= 0) throw new Error('Choose a valid image.');
  if (zoom < 1 || zoom > MAX_ZOOM || horizontal < 0 || horizontal > PERCENT || vertical < 0 || vertical > PERCENT) throw new Error('Choose a valid crop position.');
  if (!Number.isFinite(aspect) || aspect <= 0) throw new Error('Choose a valid image aspect ratio.');
  const size = Math.min(width, height * aspect) / zoom;
  return { size, x: (width - size) * horizontal / PERCENT, y: (height - size / aspect) * vertical / PERCENT };
}

export async function cropImage(source: string, zoom: number, horizontal: number, vertical: number, aspect = 1): Promise<File> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const { size, x, y } = getCropBounds(image.naturalWidth, image.naturalHeight, zoom, horizontal, vertical, aspect);
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = Math.round(AVATAR_SIZE / aspect);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not prepare the image. Try another browser or image URL.');
  context.drawImage(image, x, y, size, size / aspect, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
    result => result ? resolve(result) : reject(new Error('Image cropping failed. Try another image.')), 'image/jpeg', 0.9));
  return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
}
