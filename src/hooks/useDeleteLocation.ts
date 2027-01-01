import { useCallback, useRef, useState } from "react";
import { deleteLocation } from "../lib/api/locations";
import { deletePhotoObjects, invalidateSignedUrls } from "../lib/storage";
import { AppError, toUserMessage } from "../lib/errors";
import { invalidateLocationPhotos } from "./useLocationPhotos";
import { invalidateLocations } from "./useLocations";

export interface DeleteLocationInput {
  locationId: string;
  photoPaths: string[];
}

export interface UseDeleteLocationResult {
  remove: (input: DeleteLocationInput) => Promise<void>;
  deleting: boolean;
  error: string | null;
}

export function useDeleteLocation(): UseDeleteLocationResult {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deletingRef = useRef(false);

  const remove = useCallback(
    async ({ locationId, photoPaths }: DeleteLocationInput): Promise<void> => {
      if (deletingRef.current) {
        throw new Error("Удаление уже выполняется.");
      }

      deletingRef.current = true;
      setDeleting(true);
      setError(null);

      try {
        try {
          await deleteLocation(locationId);
        } catch (err) {
          if (err instanceof AppError) throw err;
          throw new AppError(
            "Не удалось удалить локацию. Попробуйте ещё раз.",
            { cause: err },
          );
        }

        if (photoPaths.length > 0) {
          try {
            await deletePhotoObjects(photoPaths);
          } catch (err) {
            console.warn("Не удалось удалить файлы из хранилища:", err);
          }
          invalidateSignedUrls(photoPaths);
        }

        invalidateLocationPhotos(locationId);
        invalidateLocations();
      } catch (err) {
        const message =
          err instanceof Error && err.message ? err.message : toUserMessage(err);
        setError(message);
        throw new AppError(message, { cause: err });
      } finally {
        deletingRef.current = false;
        setDeleting(false);
      }
    },
    [],
  );

  return { remove, deleting, error };
}
