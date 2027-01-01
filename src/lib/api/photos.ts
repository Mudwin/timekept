import { supabase } from "../supabase";
import type { PhotoRow } from "../database.types";

export async function fetchPhotosByLocation(
  locationId: string,
): Promise<PhotoRow[]> {
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .eq("location_id", locationId)
    .order("taken_at", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}
