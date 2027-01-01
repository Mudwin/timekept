import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import type { TakenPrecision } from "./database.types";

export function formatTakenAt(
  takenAt: string,
  precision: TakenPrecision,
): string {
  const date = parseISO(takenAt);

  if (precision === "month") {
    return format(date, "LLLL yyyy", { locale: ru });
  }

  return format(date, "d MMMM yyyy", { locale: ru });
}
