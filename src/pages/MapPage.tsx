import { useState } from "react";
import { MapView } from "../features/map/MapView";
import { Marker } from "../components/Marker";
import { DataLayerDebug } from "../components/DataLayerDebug";
import { LocationCard } from "../components/LocationCard";
import { useLocations } from "../hooks/useLocations";

export function MapPage() {
  const { locations } = useLocations();
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null,
  );

  const hasCard = selectedLocationId !== null;

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <MapView>
        {locations.map((location) => (
          <Marker
            key={location.id}
            id={location.id}
            lng={location.lng}
            lat={location.lat}
            name={location.name}
            selected={location.id === selectedLocationId}
            onSelect={setSelectedLocationId}
          />
        ))}
      </MapView>

      {hasCard ? (
        <div className="absolute top-edge left-edge z-30">
          <LocationCard
            key={selectedLocationId}
            locationId={selectedLocationId}
            onClose={() => setSelectedLocationId(null)}
          />
        </div>
      ) : null}

      {import.meta.env.DEV && <DataLayerDebug />}

      <img
        src="/logo.png"
        alt="Мы"
        className="pointer-events-none absolute top-edge left-edge z-20 h-22 w-auto select-none drop-shadow-[0px_2px_2px_rgba(0,0,0,0.5)]"
      />
    </main>
  );
}

