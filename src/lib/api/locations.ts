import { supabase } from "../supabase";
import type { LocationInsert, LocationRow } from "../database.types";

export async function fetchLocations(): Promise<LocationRow[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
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

  if (error) throw error;
  if (!data) throw new Error("Не удалось создать локацию");

  return data;
}
