import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Map as MapLibreMap } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./maplibreWorker";
import { FullScreenLoader } from "../../components/FullScreenLoader";
import { Spinner } from "../../components/Spinner";
import { MapProvider } from "./MapContext";
import {
  INITIAL_ZOOM,
  MAP_STYLE_URL,
  YEKATERINBURG_CENTER,
  loadMapStyle,
} from "./theme";

interface MapViewProps {
  children?: ReactNode;
  compactLoader?: boolean;
}

function MapViewComponent({ children, compactLoader = false }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let instance: MapLibreMap | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const start = async () => {
      let style: StyleSpecification | string = MAP_STYLE_URL;
      try {
        style = await loadMapStyle();
      } catch (err) {
        console.warn(
          "Не удалось применить тему карты, использую стиль Bright:",
          err,
        );
      }
      if (cancelled || !containerRef.current) return;

      try {
        instance = new MapLibreMap({
          container: containerRef.current,
          style,
          center: [YEKATERINBURG_CENTER.lng, YEKATERINBURG_CENTER.lat],
          zoom: INITIAL_ZOOM,
          attributionControl: { compact: true },
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            "Не удалось инициализировать карту (возможно, WebGL недоступен).",
          );
        }
        console.warn("Ошибка инициализации карты:", err);
        return;
      }

      instance.on("load", () => {
        if (cancelled) return;
        setMap(instance);
      });

      instance.on("error", (event) => {
        console.warn("Ошибка карты:", event.error);
      });

      resizeObserver = new ResizeObserver(() => {
        instance?.resize();
      });
      resizeObserver.observe(containerRef.current);
    };

    void start();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      instance?.remove();
      instance = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      {!map && !error && (
        <div className="absolute inset-0 z-10">
          {compactLoader ? (
            <div className="flex h-full w-full items-center justify-center bg-bg">
              <Spinner label="Загрузка карты" />
            </div>
          ) : (
            <FullScreenLoader />
          )}
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg px-4 text-center text-sm text-danger">
          {error}
        </div>
      )}

      <MapProvider map={map}>{map ? children : null}</MapProvider>
    </div>
  );
}

export const MapView = memo(MapViewComponent);
