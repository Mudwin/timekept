import { createContext, useContext, type ReactNode } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

const MapContext = createContext<MapLibreMap | null>(null);

interface MapProviderProps {
  map: MapLibreMap | null;
  children: ReactNode;
}

export function MapProvider({ map, children }: MapProviderProps) {
  return <MapContext.Provider value={map}>{children}</MapContext.Provider>;
}

export function useMap(): MapLibreMap | null {
  return useContext(MapContext);
}
