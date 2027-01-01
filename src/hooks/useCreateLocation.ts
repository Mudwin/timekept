import { useCallback, useRef, useState } from "react";
import { createLocation } from "../lib/api/locations";
import { createPhotos } from "../lib/api/photos";
import { AppError, toUserMessage } from "../lib/errors";
import { compressPhotoForUpload } from "../lib/image";
import { uploadPhoto } from "../lib/storage";
import type { PhotoInsert, TakenPrecision } from "../lib/database.types";
import { invalidateLocationPhotos } from "./useLocationPhotos";
import { invalidateLocations } from "./useLocations";

const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "heic",
  "heif",
  "bmp",
  "tif",
  "tiff",
  "svg",
]);

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
  "image/svg+xml": "svg",
};

const EXTENSION_ALIASES: Record<string, string> = {
  jpeg: "jpg",
  tif: "tiff",
};

function extensionFromName(name: string): string | null {
  const match = /\.([a-zA-Z0-9]+)$/.exec(name);
  if (!match) return null;

  const extension = match[1].toLowerCase();
  if (!IMAGE_EXTENSIONS.has(extension)) return null;

  return EXTENSION_ALIASES[extension] ?? extension;
}

function extensionFromMimeType(type: string): string | null {
  return MIME_EXTENSIONS[type.toLowerCase()] ?? null;
}

export function isImageFile(file: File): boolean {
  if (file.type) return file.type.toLowerCase().startsWith("image/");
  return extensionFromName(file.name) !== null;
}

export function resolveExtension(file: File): string | null {
  return extensionFromName(file.name) ?? extensionFromMimeType(file.type);
}

export interface PreparedPhoto {
  file: File;
  extension: string;
}

export async function preparePhotoForUpload(
  file: File,
): Promise<PreparedPhoto> {
  const extension = resolveExtension(file);
  if (!extension) {
    throw new Error(`Не удалось определить формат файла «${file.name}».`);
  }

  const compressed = await compressPhotoForUpload(file);
  if (compressed === file) return { file, extension };

  return {
    file: compressed,
    extension: extensionFromMimeType(compressed.type) ?? extension,
  };
}

export type CreateLocationStage = "location" | "upload" | "photos";

export interface CreateLocationProgress {
  stage: CreateLocationStage;
  uploaded: number;
  total: number;
}

export interface CreateLocationInput {
  lat: number;
  lng: number;
  takenAt: string;
  takenPrecision: TakenPrecision;
  files: File[];
}

export interface CreateLocationResult {
  locationId: string;
}

export interface UseCreateLocationResult {
  submit: (input: CreateLocationInput) => Promise<CreateLocationResult>;
  submitting: boolean;
  progress: CreateLocationProgress | null;
  error: string | null;
}

export function useCreateLocation(): UseCreateLocationResult {
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<CreateLocationProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const submit = useCallback(
    async (input: CreateLocationInput): Promise<CreateLocationResult> => {
      if (submittingRef.current) {
        throw new Error("Сохранение уже выполняется.");
      }

      submittingRef.current = true;
      setSubmitting(true);
      setError(null);
      setProgress(null);

      try {
        const prepared = input.files.filter(isImageFile).map((file) => {
          const extension = resolveExtension(file);
          if (!extension) {
            throw new Error(
              `Не удалось определить формат файла «${file.name}».`,
            );
          }
          return { file, extension };
        });

        if (prepared.length === 0) {
          throw new Error("Добавьте хотя бы одну фотографию.");
        }

        const total = prepared.length;

        setProgress({ stage: "location", uploaded: 0, total });

        let locationId: string;
        try {
          const location = await createLocation({
            lat: input.lat,
            lng: input.lng,
          });
          locationId = location.id;
        } catch (err) {
          if (err instanceof AppError) throw err;
          throw new AppError(
            "Не удалось создать локацию. Попробуйте ещё раз.",
            { cause: err },
          );
        }

        const photoRows: PhotoInsert[] = [];

        for (let index = 0; index < prepared.length; index += 1) {
          const original = prepared[index];
          setProgress({ stage: "upload", uploaded: index, total });

          const { file, extension } = await preparePhotoForUpload(
            original.file,
          );
          const path = `${locationId}/${crypto.randomUUID()}.${extension}`;

          try {
            await uploadPhoto(path, file);
          } catch (err) {
            throw new AppError(
              `Не удалось загрузить «${original.file.name}». ${toUserMessage(
                err,
                "Попробуйте ещё раз.",
              )} Строки фото не сохранены — отправьте форму ещё раз.`,
              { cause: err },
            );
          }

          photoRows.push({
            location_id: locationId,
            url: path,
            taken_at: input.takenAt,
            taken_precision: input.takenPrecision,
          });

          setProgress({ stage: "upload", uploaded: index + 1, total });
        }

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

        invalidateLocationPhotos(locationId);
        invalidateLocations();

        return { locationId };
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : toUserMessage(err);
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
