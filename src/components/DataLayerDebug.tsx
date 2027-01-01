// ВРЕМЕННО: отладочный вывод слоя данных (локации → фото → signed URL).
import { useEffect } from "react";
import { useLocations } from "../hooks/useLocations";
import { useLocationPhotos } from "../hooks/useLocationPhotos";

export function DataLayerDebug() {
  const { locations, loading, error } = useLocations();
  const firstLocationId = locations[0]?.id ?? null;
  const { photos } = useLocationPhotos(firstLocationId);

  useEffect(() => {
    console.debug("[data] локации:", {
      count: locations.length,
      loading,
      error,
    });
  }, [locations, loading, error]);

  useEffect(() => {
    if (photos.length === 0) return;
    console.debug("[data] фото локации:", firstLocationId, photos.length);
    for (const photo of photos) {
      console.debug("[data] signed url:", photo.url, photo.signedUrl);
    }
  }, [photos, firstLocationId]);

  return null;
}
