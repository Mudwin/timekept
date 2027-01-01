import { MapView } from "../features/map/MapView";
import { DataLayerDebug } from "../components/DataLayerDebug";

export function MapPage() {
  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <MapView />

      {import.meta.env.DEV && <DataLayerDebug />}

      <img
        src="/logo.png"
        alt="Мы"
        className="pointer-events-none absolute top-edge left-edge z-20 h-22 w-auto select-none drop-shadow-[0px_2px_2px_rgba(0,0,0,0.5)]"
      />
    </main>
  );
}
