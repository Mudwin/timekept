import { supabase } from "./supabase";
import { registerCacheClearer } from "./queryCache";

const BUCKET = "photos";

const SIGNED_URL_TTL_SECONDS = 3600;

const CACHE_TTL_MS = 55 * 60 * 1000;

export type SignedUrlResult = string | null;

interface CacheEntry {
  url: string;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<SignedUrlResult>>();

async function fetchSignedUrlsBatch(
  paths: string[],
): Promise<Map<string, SignedUrlResult>> {
  const result = new Map<string, SignedUrlResult>();

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

    if (error || !data) {
      for (const path of paths) result.set(path, null);
      return result;
    }

    for (const item of data) {
      if (item.path !== null) {
        result.set(item.path, item.signedUrl ?? null);
      }
    }
  } catch (err) {
    console.warn("Не удалось получить подписанные ссылки:", err);
  }

  for (const path of paths) {
    if (!result.has(path)) result.set(path, null);
  }

  return result;
}

export async function uploadPhoto(path: string, file: File): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    cacheControl: "3600",
    upsert: false,
  });

  if (error) throw error;
}

export async function deletePhotoObjects(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(BUCKET).remove(paths);

  if (error) throw error;
}

export async function getSignedUrls(
  paths: string[],
): Promise<Map<string, SignedUrlResult>> {
  const result = new Map<string, SignedUrlResult>();
  const uniquePaths = [...new Set(paths)];
  const now = Date.now();
  const toFetch: string[] = [];
  const pending: Promise<void>[] = [];

  for (const path of uniquePaths) {
    const cached = cache.get(path);
    if (cached && cached.expiresAt > now) {
      result.set(path, cached.url);
      continue;
    }

    const existing = inFlight.get(path);
    if (existing) {
      pending.push(
        existing.then((url) => {
          result.set(path, url);
        }),
      );
      continue;
    }

    toFetch.push(path);
  }

  if (toFetch.length > 0) {
    const batch = fetchSignedUrlsBatch(toFetch);

    for (const path of toFetch) {
      const perPath = batch
        .then((batchResult) => {
          const url = batchResult.get(path) ?? null;
          if (url) {
            cache.set(path, { url, expiresAt: Date.now() + CACHE_TTL_MS });
          }
          return url;
        })
        .finally(() => {
          inFlight.delete(path);
        });

      inFlight.set(path, perPath);
      pending.push(
        perPath.then((url) => {
          result.set(path, url);
        }),
      );
    }
  }

  await Promise.all(pending);
  return result;
}

export function clearSignedUrlCache(): void {
  cache.clear();
}

export function invalidateSignedUrl(path: string): void {
  cache.delete(path);
}

export function invalidateSignedUrls(paths: string[]): void {
  for (const path of paths) cache.delete(path);
}

registerCacheClearer(clearSignedUrlCache);
