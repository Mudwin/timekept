import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { MapView } from "../features/map/MapView";
import { SelectionProvider } from "../features/map/SelectionContext";
import { Marker } from "../components/Marker";
import { DataLayerDebug } from "../components/DataLayerDebug";
import { LocationCard } from "../components/LocationCard";
import { LocationCardMobile } from "../components/LocationCardMobile";
import { useLocations } from "../hooks/useLocations";
import { useMediaQuery } from "../hooks/useMediaQuery";

const MOBILE_QUERY = "(max-width: 767px)";

interface MapLocationState {
  createdLocationId?: string;
}

export function MapPage() {
  const { locations } = useLocations();
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const createdLocationId =
    (routerLocation.state as MapLocationState | null)?.createdLocationId ??
    null;

  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    createdLocationId,
  );
  const [notice, setNotice] = useState<string | null>(
    createdLocationId ? "Локация добавлена на карту" : null,
  );

  useEffect(() => {
    if (!createdLocationId) return;
    navigate(routerLocation.pathname, { replace: true, state: null });
  }, [createdLocationId, navigate, routerLocation.pathname]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectLocation = useCallback((id: string) => {
    setSelectedLocationId(id);
  }, []);

  const closeCard = useCallback(() => {
    setSelectedLocationId(null);
  }, []);

  const markers = useMemo(
    () =>
      locations.map((location) => (
        <Marker
          key={location.id}
          id={location.id}
          lng={location.lng}
          lat={location.lat}
        />
      )),
    [locations],
  );

  const hasCard = selectedLocationId !== null;

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <SelectionProvider
        selectedId={selectedLocationId}
        select={selectLocation}
      >
        <MapView>{markers}</MapView>
      </SelectionProvider>

      {hasCard ? (
        isMobile ? (
          <LocationCardMobile
            key={selectedLocationId}
            locationId={selectedLocationId}
            onClose={closeCard}
          />
        ) : (
          <div className="absolute top-edge left-edge z-30">
            <LocationCard
              key={selectedLocationId}
              locationId={selectedLocationId}
              onClose={closeCard}
            />
          </div>
        )
      ) : null}

      {notice ? (
        <div
          role="status"
          className="absolute bottom-edge left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-success-soft py-2 pr-2 pl-4 text-sm font-medium text-success shadow-lg"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Закрыть уведомление"
            className="grid size-6 cursor-pointer place-items-center rounded-full text-base leading-none transition hover:bg-success/10 active:scale-95"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      ) : null}

      {import.meta.env.DEV && <DataLayerDebug />}

      <img
        src="/logo.png"
        alt="Мы"
        className="pointer-events-none absolute top-edge left-edge z-20 h-14 w-auto select-none drop-shadow-[0px_2px_2px_rgba(0,0,0,0.5)] md:h-22"
      />
    </main>
  );
}
