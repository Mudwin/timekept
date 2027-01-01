import { supabase } from "../supabase";
import type {
  PhotoInsert,
  PhotoRow,
  TakenPrecision,
} from "../database.types";
import { AppError, handleAuthError, toUserMessage } from "../errors";

export async function fetchAllPhotos(): Promise<PhotoRow[]> {
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .order("taken_at", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось загрузить фотографии."), {
      cause: error,
    });
  }
  return data ?? [];
}

export async function fetchPhotosByLocation(
  locationId: string,
): Promise<PhotoRow[]> {
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .eq("location_id", locationId)
    .order("taken_at", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось загрузить фотографии."), {
      cause: error,
    });
  }
  return data ?? [];
}

export async function createPhotos(input: PhotoInsert[]): Promise<PhotoRow[]> {
  if (input.length === 0) return [];

  const { data, error } = await supabase.from("photos").insert(input).select();

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось сохранить фотографии."), {
      cause: error,
    });
  }
  return data ?? [];
}

export async function updatePhotosDate(
  ids: string[],
  takenAt: string,
  takenPrecision: TakenPrecision,
): Promise<void> {
  if (ids.length === 0) return;

  const { error } = await supabase
    .from("photos")
    .update({ taken_at: takenAt, taken_precision: takenPrecision })
    .in("id", ids);

  if (error) {
    handleAuthError(error);
    throw new AppError(
      toUserMessage(error, "Не удалось обновить дату фотографий."),
      { cause: error },
    );
  }
}

export async function deletePhotos(ids: string[]): Promise<void> {
  if (ids.length === 0) return;

  const { error } = await supabase.from("photos").delete().in("id", ids);

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось удалить фотографии."), {
      cause: error,
    });
  }
}
