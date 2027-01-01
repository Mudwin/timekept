import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPhotosByLocation } from "../lib/api/photos";
import type { PhotoRow } from "../lib/database.types";
import { getSignedUrls } from "../lib/storage";
import { registerCacheClearer } from "../lib/queryCache";

export interface PhotoWithUrl extends PhotoRow {
  signedUrl: string | null;
}

const photoRowsCache = new Map<string, PhotoRow[]>();
const photoRowsInFlight = new Map<string, Promise<PhotoRow[]>>();

function loadPhotoRows(locationId: string): Promise<PhotoRow[]> {
  const cached = photoRowsCache.get(locationId);
  if (cached) return Promise.resolve(cached);

  const existing = photoRowsInFlight.get(locationId);
  if (existing) return existing;

  const promise = fetchPhotosByLocation(locationId)
    .then((rows) => {
      photoRowsCache.set(locationId, rows);
      return rows;
    })
    .finally(() => {
      photoRowsInFlight.delete(locationId);
    });

  photoRowsInFlight.set(locationId, promise);
  return promise;
}

async function loadPhotosWithUrls(locationId: string): Promise<PhotoWithUrl[]> {
  const rows = await loadPhotoRows(locationId);
  const urlMap = await getSignedUrls(rows.map((row) => row.url));
  return rows.map((row) => ({
    ...row,
    signedUrl: urlMap.get(row.url) ?? null,
  }));
}

export function invalidateLocationPhotos(locationId?: string): void {
  if (locationId) {
    photoRowsCache.delete(locationId);
  } else {
    photoRowsCache.clear();
  }
}

registerCacheClearer(() => {
  invalidateLocationPhotos();
});

export interface UseLocationPhotosResult {
  photos: PhotoWithUrl[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useLocationPhotos(
  locationId: string | null,
): UseLocationPhotosResult {
  const [photos, setPhotos] = useState<PhotoWithUrl[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!locationId) return;

    let cancelled = false;

    const run = async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const next = await loadPhotosWithUrls(locationId);
        if (cancelled) return;
        setPhotos(next);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setPhotos([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [locationId]);

  const refetch = useCallback(async (): Promise<void> => {
    if (!locationId) return;

    invalidateLocationPhotos(locationId);
    setLoading(true);
    setError(null);
    try {
      const next = await loadPhotosWithUrls(locationId);
      if (!mountedRef.current) return;
      setPhotos(next);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err : new Error(String(err)));
      setPhotos([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [locationId]);

  return {
    photos: locationId ? photos : [],
    loading: locationId ? loading : false,
    error: locationId ? error : null,
    refetch,
  };
}
