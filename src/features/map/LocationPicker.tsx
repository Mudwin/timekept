import { useEffect, useRef } from "react";
import { Marker as MapLibreMarker, type MapMouseEvent } from "maplibre-gl";
import pinUrl from "../../assets/icons/pin.svg";
import { MapView } from "./MapView";
import { useMap } from "./MapContext";

export interface PickedCoords {
  lat: number;
  lng: number;
}

interface LocationPickerProps {
  coordinates: PickedCoords | null;
  onPick: (coords: PickedCoords) => void;
  onClear: () => void;
  disabled?: boolean;
}

export function LocationPicker({
  coordinates,
  onPick,
  onClear,
  disabled = false,
}: LocationPickerProps) {
  return (
    <div className="relative h-64 overflow-hidden rounded-xl border border-border-strong sm:h-80">
      <MapView compactLoader>
        <PickerMarker
          coordinates={coordinates}
          onPick={onPick}
          onClear={onClear}
          disabled={disabled}
        />
      </MapView>
    </div>
  );
}

const REMOVE_GUARD_MS = 500;

function PickerMarker({
  coordinates,
  onPick,
  onClear,
  disabled,
}: LocationPickerProps) {
  const map = useMap();

  const onPickRef = useRef(onPick);
  const onClearRef = useRef(onClear);
  const disabledRef = useRef(disabled);
  const coordinatesRef = useRef(coordinates);
  const markerRef = useRef<MapLibreMarker | null>(null);
  const placedAtRef = useRef(0);

  useEffect(() => {
    onPickRef.current = onPick;
    onClearRef.current = onClear;
    disabledRef.current = disabled;
    coordinatesRef.current = coordinates;
  });

  useEffect(() => {
    if (!map) return;
    map.doubleClickZoom.disable();
    return () => {
      map.doubleClickZoom.enable();
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;

    const handleClick = (event: MapMouseEvent) => {
      if (disabledRef.current) return;
      placedAtRef.current = Date.now();
      onPickRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng });
    };

    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [map]);

  const hasMarker = coordinates !== null;

  useEffect(() => {
    if (!map || !hasMarker) return;

    const initial = coordinatesRef.current;
    if (!initial) return;

    const element = document.createElement("button");
    element.type = "button";
    element.className =
      "group m-0 block cursor-pointer border-0 bg-transparent p-0 outline-none";
    element.setAttribute("aria-label", "Убрать выбранную точку");

    const image = document.createElement("img");
    image.src = pinUrl;
    image.alt = "";
    image.draggable = false;
    image.className =
      "block h-10 w-auto -mb-[4.17px] select-none origin-[50%_89.6%] transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-95";
    element.appendChild(image);

    const handleClick = (event: MouseEvent) => {
      event.stopPropagation();
      if (disabledRef.current) return;
      if (Date.now() - placedAtRef.current < REMOVE_GUARD_MS) return;
      onClearRef.current();
    };
    element.addEventListener("click", handleClick);

    const marker = new MapLibreMarker({ element, anchor: "bottom" })
      .setLngLat([initial.lng, initial.lat])
      .addTo(map);
    markerRef.current = marker;

    return () => {
      element.removeEventListener("click", handleClick);
      marker.remove();
      markerRef.current = null;
    };
  }, [map, hasMarker]);

  useEffect(() => {
    if (!coordinates) return;
    markerRef.current?.setLngLat([coordinates.lng, coordinates.lat]);
  }, [coordinates]);

  return null;
}
