import imageCompression from "browser-image-compression";
import { registerCacheClearer } from "./queryCache";

const DEFAULT_MAX_DIMENSION = 960;
const DEFAULT_QUALITY = 0.82;

const objectUrlCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

export interface ThumbnailOptions {
  maxWidthOrHeight?: number;
  quality?: number;
}

function resolveOptions(options: ThumbnailOptions): Required<ThumbnailOptions> {
  return {
    maxWidthOrHeight: options.maxWidthOrHeight ?? DEFAULT_MAX_DIMENSION,
    quality: options.quality ?? DEFAULT_QUALITY,
  };
}

function cacheKey(sourceUrl: string, options: ThumbnailOptions): string {
  const resolved = resolveOptions(options);
  return `${resolved.maxWidthOrHeight}@${resolved.quality}@${sourceUrl}`;
}

async function createThumbnailObjectUrl(
  sourceUrl: string,
  options: ThumbnailOptions,
): Promise<string> {
  const resolved = resolveOptions(options);

  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(
      `Не удалось загрузить изображение (HTTP ${response.status})`,
    );
  }

  const blob = await response.blob();
  const file = new File([blob], "photo", { type: blob.type });

  const compressed = await imageCompression(file, {
    maxWidthOrHeight: resolved.maxWidthOrHeight,
    initialQuality: resolved.quality,
    useWebWorker: true,
  });

  return URL.createObjectURL(compressed);
}

export function getThumbnailUrl(
  sourceUrl: string,
  options: ThumbnailOptions = {},
): Promise<string> {
  const key = cacheKey(sourceUrl, options);

  const cached = objectUrlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = createThumbnailObjectUrl(sourceUrl, options)
    .then((url) => {
      objectUrlCache.set(key, url);
      return url;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export function clearThumbnailCache(): void {
  for (const url of objectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrlCache.clear();
  inFlight.clear();
}

const UPLOAD_MAX_DIMENSION = 2560;
const UPLOAD_QUALITY = 0.85;
const UPLOAD_SKIP_BELOW_BYTES = 400 * 1024;

const UPLOAD_SKIP_TYPES = new Set(["image/gif", "image/svg+xml"]);

function shouldCompressForUpload(file: File): boolean {
  if (UPLOAD_SKIP_TYPES.has(file.type.toLowerCase())) return false;
  return file.size > UPLOAD_SKIP_BELOW_BYTES;
}

export async function compressPhotoForUpload(file: File): Promise<File> {
  if (!shouldCompressForUpload(file)) return file;

  try {
    const compressed = await imageCompression(file, {
      maxWidthOrHeight: UPLOAD_MAX_DIMENSION,
      initialQuality: UPLOAD_QUALITY,
      useWebWorker: true,
    });

    return compressed.size < file.size ? compressed : file;
  } catch (error) {
    console.warn(
      `Не удалось сжать «${file.name}», загружается оригинал:`,
      error,
    );
    return file;
  }
}

registerCacheClearer(clearThumbnailCache);
