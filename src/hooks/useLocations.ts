import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLocations } from "../lib/api/locations";
import type { LocationRow } from "../lib/database.types";
import { registerCacheClearer } from "../lib/queryCache";

let cachedLocations: LocationRow[] | null = null;
let inFlight: Promise<LocationRow[]> | null = null;

function loadLocations(): Promise<LocationRow[]> {
  if (cachedLocations) return Promise.resolve(cachedLocations);

  if (!inFlight) {
    inFlight = fetchLocations()
      .then((rows) => {
        cachedLocations = rows;
        return rows;
      })
      .finally(() => {
        inFlight = null;
      });
  }

  return inFlight;
}

export function invalidateLocations(): void {
  cachedLocations = null;
}

registerCacheClearer(invalidateLocations);

export interface UseLocationsResult {
  locations: LocationRow[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useLocations(): UseLocationsResult {
  const [locations, setLocations] = useState<LocationRow[]>(
    () => cachedLocations ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => cachedLocations === null,
  );
  const [error, setError] = useState<Error | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;

    const run = async (): Promise<void> => {
      try {
        const rows = await loadLocations();
        if (!activeRef.current) return;
        setLocations(rows);
        setError(null);
      } catch (err) {
        if (!activeRef.current) return;
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (activeRef.current) setLoading(false);
      }
    };

    void run();

    return () => {
      activeRef.current = false;
    };
  }, []);

  const refetch = useCallback(async (): Promise<void> => {
    invalidateLocations();
    setLoading(true);
    setError(null);
    try {
      const rows = await loadLocations();
      setLocations(rows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, []);

  return { locations, loading, error, refetch };
}
