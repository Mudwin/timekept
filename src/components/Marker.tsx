import { useEffect, useRef } from "react";
import { Marker as MapLibreMarker } from "maplibre-gl";
import pinUrl from "../assets/icons/pin.svg";
import { useMap } from "../features/map/MapContext";

interface MarkerProps {
  id: string;
  lng: number;
  lat: number;
  name?: string | null;
  selected?: boolean;
  onSelect: (id: string) => void;
}

export function Marker({
  id,
  lng,
  lat,
  name = null,
  selected = false,
  onSelect,
}: MarkerProps) {
  const map = useMap();
  const mapRef = useRef(map);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selected);

  useEffect(() => {
    mapRef.current = map;
    onSelectRef.current = onSelect;
    selectedRef.current = selected;
  });

  useEffect(() => {
    const target = mapRef.current;
    if (!target) return;

    const element = document.createElement("button");
    element.type = "button";
    element.className =
      "group m-0 block cursor-pointer border-0 bg-transparent p-0 outline-none";
    element.setAttribute("aria-label", "Локация");

    const image = document.createElement("img");
    image.src = pinUrl;
    image.alt = "";
    image.draggable = false;
    image.className = [
      "block h-10 w-auto -mb-[4.17px] select-none",
      "origin-[50%_89.6%] transition-transform duration-150 ease-out",
      "group-hover:scale-110 group-active:scale-95",
      selectedRef.current ? "scale-110" : "",
    ]
      .filter(Boolean)
      .join(" ");

    element.appendChild(image);

    const handleClick = () => {
      onSelectRef.current(id);
    };
    element.addEventListener("click", handleClick);

    const marker = new MapLibreMarker({ element, anchor: "bottom" })
      .setLngLat([lng, lat])
      .addTo(target);

    buttonRef.current = element;
    imageRef.current = image;

    return () => {
      element.removeEventListener("click", handleClick);
      marker.remove();
      buttonRef.current = null;
      imageRef.current = null;
    };
  }, [id, lng, lat]);

  useEffect(() => {
    imageRef.current?.classList.toggle("scale-110", selected);
  }, [selected]);

  useEffect(() => {
    const element = buttonRef.current;
    if (!element) return;
    element.setAttribute("aria-label", name ? `Локация: ${name}` : "Локация");
  }, [name]);

  return null;
}
