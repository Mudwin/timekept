import { supabase } from "../supabase";
import type { LocationInsert, LocationRow } from "../database.types";
import { AppError, handleAuthError, toUserMessage } from "../errors";

export async function fetchLocations(): Promise<LocationRow[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    handleAuthError(error);
    throw new AppError(
      toUserMessage(error, "Не удалось загрузить точки на карту."),
      { cause: error },
    );
  }
  return data ?? [];
}

export async function createLocation(
  input: LocationInsert,
): Promise<LocationRow> {
  const { data, error } = await supabase
    .from("locations")
    .insert(input)
    .select()
    .single();

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось создать локацию."), {
      cause: error,
    });
  }
  if (!data) {
    throw new AppError("Не удалось создать локацию: сервер не вернул данные.");
  }

  return data;
}

export async function updateLocation(
  id: string,
  input: Pick<LocationInsert, "lat" | "lng">,
): Promise<LocationRow> {
  const { data, error } = await supabase
    .from("locations")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось обновить локацию."), {
      cause: error,
    });
  }
  if (!data) {
    throw new AppError("Не удалось обновить локацию: сервер не вернул данные.");
  }

  return data;
}

export async function deleteLocation(id: string): Promise<void> {
  const { error } = await supabase.from("locations").delete().eq("id", id);

  if (error) {
    handleAuthError(error);
    throw new AppError(toUserMessage(error, "Не удалось удалить локацию."), {
      cause: error,
    });
  }
}
