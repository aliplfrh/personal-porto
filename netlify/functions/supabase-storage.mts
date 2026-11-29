import { randomUUID } from 'node:crypto';

const BUCKET = 'portfolio-assets';
const MAX_SIZE = 5 * 1024 * 1024;

export class ImageValidationError extends Error {}
export class StorageConfigurationError extends Error {}

type StorageConfig = { url: string | undefined; serviceKey: string | undefined };

function imageExtension(bytes: Uint8Array, mime: string): string | null {
  if (mime === 'image/png' && bytes.length >= 8 &&
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => bytes[i] === v)) return 'png';
  if (mime === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (mime === 'image/gif' && bytes.length >= 6 &&
      new TextDecoder().decode(bytes.slice(0, 6)).match(/^GIF8[79]a$/)) return 'gif';
  if (mime === 'image/webp' && bytes.length >= 12 &&
      new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' &&
      new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP') return 'webp';
  return null;
}

/** Store a public portfolio image; the service key must only be supplied server-side. */
export async function uploadImage(
  file: File,
  config: StorageConfig,
  fetcher: typeof fetch = fetch,
  createId: () => string = randomUUID,
): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
    throw new ImageValidationError('Unsupported image type. Use PNG, JPEG, GIF or WebP.');
  }
  if (file.size === 0) throw new ImageValidationError('Image is empty.');
  if (file.size > MAX_SIZE) throw new ImageValidationError('Image must be under 5MB.');

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const extension = imageExtension(bytes, file.type);
  if (!extension) throw new ImageValidationError('Invalid image data.');

  const { url, serviceKey } = config;
  if (!url || !serviceKey) throw new StorageConfigurationError('Supabase Storage is not configured.');
  let origin: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
    origin = parsed.origin;
  } catch {
    throw new StorageConfigurationError('Supabase Storage URL is invalid.');
  }

  return uploadObject(file, `images/${createId()}.${extension}`, config, fetcher);
}

/** Store any allowed portfolio file (resume PDFs included) in the same public bucket. */
export async function uploadObject(
  file: File,
  path: string,
  config: StorageConfig,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const { url, serviceKey } = config;
  if (!url || !serviceKey) throw new StorageConfigurationError('Supabase Storage is not configured.');
  let origin: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
    origin = parsed.origin;
  } catch {
    throw new StorageConfigurationError('Supabase Storage URL is invalid.');
  }

  const objectPath = `${BUCKET}/${path}`;
  const response = await fetcher(`${origin}/storage/v1/object/${objectPath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': file.type,
      'Cache-Control': 'max-age=31536000',
    },
    body: file,
  });

  if (!response.ok) throw new Error('Image upload failed.');
  return `${origin}/storage/v1/object/public/${objectPath}`;
}
