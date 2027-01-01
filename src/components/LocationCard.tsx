import { useState, type ReactNode } from "react";
import arrowIcon from "../assets/icons/arrow.svg";
import calendarIcon from "../assets/icons/calendar.svg";
import crossIcon from "../assets/icons/cross.svg";
import {
  useLocationPhotos,
  type PhotoWithUrl,
} from "../hooks/useLocationPhotos";
import { useThumbnail } from "../hooks/useThumbnail";
import { formatTakenAt } from "../lib/format";
import { PhotoViewer } from "./PhotoViewer";

const CARD_WIDTH_CLASS = "w-[400px]";

interface LocationCardProps {
  locationId: string | null;
  onClose: () => void;
}

export function LocationCard({ locationId, onClose }: LocationCardProps) {
  const { photos, loading, error } = useLocationPhotos(locationId);

  const hasPhotos = photos.length > 0;

  const [index, setIndex] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const safeIndex = hasPhotos ? Math.min(index, photos.length - 1) : 0;
  const current: PhotoWithUrl | null = hasPhotos ? photos[safeIndex] : null;

  const goPrev = () => setIndex((i) => (i - 1 + photos.length) % photos.length);
  const goNext = () => setIndex((i) => (i + 1) % photos.length);

  return (
    <div className="flex items-start gap-3">
      <div
        className={`${CARD_WIDTH_CLASS} rounded-2xl border border-border-strong bg-accent-100 p-3 shadow-lg`}
      >
        {loading ? (
          <CardSkeleton />
        ) : error ? (
          <CardMessage>Не удалось загрузить фотографии</CardMessage>
        ) : current ? (
          <PhotoSlide
            key={current.id}
            photo={current}
            position={safeIndex + 1}
            total={photos.length}
            onPrev={goPrev}
            onNext={goNext}
            onOpen={() => setViewerIndex(safeIndex)}
          />
        ) : (
          <CardMessage>Фотографий пока нет</CardMessage>
        )}

        {current && !loading ? (
          <div className="mt-3 flex items-center gap-2 px-1 text-sm text-text-muted">
            <img src={calendarIcon} alt="" className="size-6 shrink-0" />
            <span>
              {formatTakenAt(current.taken_at, current.taken_precision)}
            </span>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть карточку"
        className="group grid size-11 shrink-0 cursor-pointer place-items-center"
      >
        <span className="grid size-9 place-items-center rounded-full bg-neutral-500/55 text-white shadow-sm backdrop-blur-sm transition group-hover:bg-neutral-600/70 group-active:scale-95">
          <img src={crossIcon} alt="" className="size-4 brightness-0 invert" />
        </span>
      </button>

      {viewerIndex !== null && photos.length > 0 ? (
        <PhotoViewer
          photos={photos}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      ) : null}
    </div>
  );
}

interface PhotoSlideProps {
  photo: PhotoWithUrl;
  position: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onOpen: () => void;
}

function PhotoSlide({
  photo,
  position,
  total,
  onPrev,
  onNext,
  onOpen,
}: PhotoSlideProps) {
  const thumbUrl = useThumbnail(photo.signedUrl);
  const multiple = total > 1;

  return (
    <div className="relative overflow-hidden rounded-xl bg-surface-sunken">
      {thumbUrl ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Открыть фото во весь экран"
          className="block w-full cursor-zoom-in"
        >
          <img
            src={thumbUrl}
            alt=""
            draggable={false}
            className="block max-h-[60vh] w-full object-contain select-none"
          />
        </button>
      ) : (
        <div className="aspect-[4/3] w-full animate-pulse bg-surface-sunken" />
      )}

      {multiple ? (
        <>
          <CarouselButton
            side="left"
            label="Предыдущее фото"
            onClick={onPrev}
          />
          <CarouselButton
            side="right"
            label="Следующее фото"
            onClick={onNext}
          />
          <div className="pointer-events-none absolute top-2 right-2 rounded-full bg-neutral-900/45 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
            {position} / {total}
          </div>
        </>
      ) : null}
    </div>
  );
}

interface CarouselButtonProps {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}

function CarouselButton({ side, label, onClick }: CarouselButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`group absolute top-1/2 z-10 grid size-11 -translate-y-1/2 cursor-pointer place-items-center ${
        side === "left" ? "left-1" : "right-1"
      }`}
    >
      <span className="grid size-9 place-items-center rounded-full bg-neutral-500/55 text-white shadow-sm backdrop-blur-sm transition group-hover:bg-neutral-600/70 group-active:scale-95">
        <img
          src={arrowIcon}
          alt=""
          className={`size-4 brightness-0 invert ${
            side === "left" ? "rotate-180" : ""
          }`}
        />
      </span>
    </button>
  );
}

function CardMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-surface-sunken px-4 text-center text-sm text-text-subtle">
      {children}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/3] w-full rounded-xl bg-surface-sunken" />
      <div className="mt-3 flex items-center gap-2 px-1">
        <div className="size-6 rounded bg-surface-sunken" />
        <div className="h-4 w-32 rounded bg-surface-sunken" />
      </div>
    </div>
  );
}
