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
