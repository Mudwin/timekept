import { useCallback, useRef, useState } from "react";
import { updateLocation } from "../lib/api/locations";
import {
  createPhotos,
  deletePhotos,
  updatePhotosDate,
} from "../lib/api/photos";
import { AppError, toUserMessage } from "../lib/errors";
import {
  deletePhotoObjects,
  invalidateSignedUrls,
  uploadPhoto,
} from "../lib/storage";
import type { PhotoInsert, TakenPrecision } from "../lib/database.types";
import {
  invalidateLocationPhotos,
  type PhotoWithUrl,
} from "./useLocationPhotos";
import { invalidateLocations } from "./useLocations";
import {
  isImageFile,
  preparePhotoForUpload,
  resolveExtension,
} from "./useCreateLocation";

export type UpdateLocationStage =
  | "location"
  | "cleanup"
  | "upload"
  | "photos"
  | "dates";

export interface UpdateLocationProgress {
  stage: UpdateLocationStage;
  uploaded: number;
  total: number;
}

export interface UpdateLocationInput {
  locationId: string;
  lat: number;
  lng: number;
  takenAt: string;
  takenPrecision: TakenPrecision;
  keptPhotos: PhotoWithUrl[];
  removedPhotos: PhotoWithUrl[];
  newFiles: File[];
}

export interface UpdateLocationResult {
  locationId: string;
}

export interface UseUpdateLocationResult {
  submit: (input: UpdateLocationInput) => Promise<UpdateLocationResult>;
  submitting: boolean;
  progress: UpdateLocationProgress | null;
  error: string | null;
}

export function useUpdateLocation(): UseUpdateLocationResult {
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<UpdateLocationProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const submit = useCallback(
    async (input: UpdateLocationInput): Promise<UpdateLocationResult> => {
      if (submittingRef.current) {
        throw new Error("Сохранение уже выполняется.");
      }

      submittingRef.current = true;
      setSubmitting(true);
      setError(null);
      setProgress(null);

      try {
        const prepared = input.newFiles.filter(isImageFile).map((file) => {
          const extension = resolveExtension(file);
          if (!extension) {
            throw new Error(
              `Не удалось определить формат файла «${file.name}».`,
            );
          }
          return { file, extension };
        });

        const total = prepared.length;

        setProgress({ stage: "location", uploaded: 0, total });
        try {
          await updateLocation(input.locationId, {
            lat: input.lat,
            lng: input.lng,
          });
        } catch (err) {
          if (err instanceof AppError) throw err;
          throw new AppError(
            "Не удалось обновить локацию. Попробуйте ещё раз.",
            { cause: err },
          );
        }

        if (input.removedPhotos.length > 0) {
          setProgress({ stage: "cleanup", uploaded: 0, total });

          const removedIds = input.removedPhotos.map((photo) => photo.id);
          const removedPaths = input.removedPhotos.map((photo) => photo.url);

          try {
            await deletePhotos(removedIds);
          } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError(
              "Не удалось удалить фотографии. Попробуйте ещё раз.",
              { cause: err },
            );
          }

          try {
            await deletePhotoObjects(removedPaths);
          } catch (err) {
            console.warn("Не удалось удалить файлы из хранилища:", err);
          }

          invalidateSignedUrls(removedPaths);
        }

        const photoRows: PhotoInsert[] = [];

        for (let index = 0; index < prepared.length; index += 1) {
          const original = prepared[index];
          setProgress({ stage: "upload", uploaded: index, total });

          const { file, extension } = await preparePhotoForUpload(original.file);
          const path = `${input.locationId}/${crypto.randomUUID()}.${extension}`;

          try {
            await uploadPhoto(path, file);
          } catch (err) {
            throw new AppError(
              `Не удалось загрузить «${original.file.name}». ${toUserMessage(
                err,
                "Попробуйте ещё раз.",
              )} Новые фото не сохранены — отправьте форму ещё раз.`,
              { cause: err },
            );
          }

          photoRows.push({
            location_id: input.locationId,
            url: path,
            taken_at: input.takenAt,
            taken_precision: input.takenPrecision,
          });

          setProgress({ stage: "upload", uploaded: index + 1, total });
        }

        if (photoRows.length > 0) {
          setProgress({ stage: "photos", uploaded: total, total });
          try {
            await createPhotos(photoRows);
          } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError(
              "Не удалось сохранить фотографии. Попробуйте ещё раз.",
              { cause: err },
            );
          }
        }

        if (input.keptPhotos.length > 0) {
          setProgress({ stage: "dates", uploaded: total, total });
          try {
            await updatePhotosDate(
              input.keptPhotos.map((photo) => photo.id),
              input.takenAt,
              input.takenPrecision,
            );
          } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError(
              "Не удалось обновить дату фотографий. Попробуйте ещё раз.",
              { cause: err },
            );
          }
        }

        invalidateLocationPhotos(input.locationId);
        invalidateLocations();

        return { locationId: input.locationId };
      } catch (err) {
        const message =
          err instanceof Error && err.message ? err.message : toUserMessage(err);
        setError(message);
        throw new AppError(message, { cause: err });
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
        setProgress(null);
      }
    },
    [],
  );

  return { submit, submitting, progress, error };
}
