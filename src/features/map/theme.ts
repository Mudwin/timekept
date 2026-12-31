import type { StyleSpecification } from "maplibre-gl";

export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/bright";

export const YEKATERINBURG_CENTER = { lng: 60.6057, lat: 56.8389 } as const;

export const INITIAL_ZOOM = 12;

export interface MapPalette {
  background: string;
  water: string;
  waterway: string;
  park: string;
  wood: string;
  road: string;
  roadMotorway: string;
  roadCasing: string;
  roadCasingMinor: string;
  roadPath: string;
}

export const mapPalette: MapPalette = {
  background: "#faf9f7",
  water: "#e7eef4",
  waterway: "#b3cbdd",
  park: "#e6efe1",
  wood: "#c7ddc0",
  road: "#ffffff",
  roadMotorway: "#f7d9b3",
  roadCasing: "#e3c29a",
  roadCasingMinor: "#ded8ce",
  roadPath: "#cbbcab",
};

const rawColorMap: Record<string, string> = {
  "#f8f4f0": mapPalette.background,
  "#aecfe2": mapPalette.water, // заливка водоёмов
  "hsl(210,67%,85%)": mapPalette.water, // пересыхающие водоёмы
  "#a0c8f0": mapPalette.waterway, // реки/каналы/ручьи
  "#74aee9": mapPalette.waterway, // подписи водных линий
  "#495e91": mapPalette.waterway, // подписи названий воды
  "#d8e8c8": mapPalette.park, // парки, газоны, public_park
  "#6a4": mapPalette.wood, // #66aa44 — лес
  "#e9ac77": mapPalette.roadCasing, // casing основных дорог
  "#cfcdca": mapPalette.roadCasingMinor, // casing второстепенных дорог
  "#fea": mapPalette.roadMotorway, // #ffeeaa — secondary/primary/trunk
  "#fc8": mapPalette.roadMotorway, // #ffcc88 — motorway
  "#fff4c6": mapPalette.roadMotorway, // туннели: secondary/trunk/primary
  "#ffdaa6": mapPalette.roadMotorway, // туннели: motorway
  "#cba": mapPalette.roadPath, // #ccbbaa — пешеходные дорожки
};

function normalizeColor(value: string): string {
  const v = value.trim().toLowerCase();
  const short = /^#([0-9a-f]{3})$/.exec(v);
  if (short) {
    const [r, g, b] = short[1];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return v;
}

const colorMap: Record<string, string> = Object.fromEntries(
  Object.entries(rawColorMap).map(([from, to]) => [normalizeColor(from), to]),
);

function replaceColors(value: unknown): unknown {
  if (typeof value === "string") {
    return colorMap[normalizeColor(value)] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map(replaceColors);
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      result[key] = replaceColors(child);
    }
    return result;
  }
  return value;
}

export function applyPalette(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((layer) => {
    if (!layer.paint) return layer;
    return { ...layer, paint: replaceColors(layer.paint) };
  }) as StyleSpecification["layers"];

  return { ...style, layers };
}

export async function loadMapStyle(): Promise<StyleSpecification> {
  const response = await fetch(MAP_STYLE_URL);
  if (!response.ok) {
    throw new Error(
      `Не удалось загрузить стиль карты (HTTP ${response.status})`,
    );
  }
  const style = (await response.json()) as StyleSpecification;
  return applyPalette(style);
}
