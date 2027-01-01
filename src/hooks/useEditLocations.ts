import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLocations } from "../lib/api/locations";
import { fetchAllPhotos } from "../lib/api/photos";
import type { LocationRow } from "../lib/database.types";
import { getSignedUrls } from "../lib/storage";
import type { PhotoWithUrl } from "./useLocationPhotos";

export interface EditLocationItem {
  location: LocationRow;
  photos: PhotoWithUrl[];
  firstPhoto: PhotoWithUrl | null;
}

async function loadEditLocations(): Promise<EditLocationItem[]> {
  const [locations, photos] = await Promise.all([
    fetchLocations(),
    fetchAllPhotos(),
  ]);

  const urlMap = await getSignedUrls(photos.map((photo) => photo.url));

  const byLocation = new Map<string, PhotoWithUrl[]>();
  for (const photo of photos) {
    const list = byLocation.get(photo.location_id) ?? [];
    list.push({ ...photo, signedUrl: urlMap.get(photo.url) ?? null });
    byLocation.set(photo.location_id, list);
  }

  return locations.map((location) => {
    const list = byLocation.get(location.id) ?? [];
    return {
      location,
      photos: list,
      firstPhoto: list[0] ?? null,
    };
  });
}

export interface UseEditLocationsResult {
  items: EditLocationItem[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useEditLocations(): UseEditLocationsResult {
  const [items, setItems] = useState<EditLocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const run = async (): Promise<void> => {
      try {
        const next = await loadEditLocations();
        if (cancelled || !mountedRef.current) return;
        setItems(next);
        setError(null);
      } catch (err) {
        if (cancelled || !mountedRef.current) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setItems([]);
      } finally {
        if (!cancelled && mountedRef.current) setLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const next = await loadEditLocations();
      if (!mountedRef.current) return;
      setItems(next);
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err : new Error(String(err)));
      setItems([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  return { items, loading, error, refetch };
}
