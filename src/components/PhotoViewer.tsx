import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import { createPortal } from "react-dom";
import arrowIcon from "../assets/icons/arrow.svg";
import crossIcon from "../assets/icons/cross.svg";
import type { PhotoWithUrl } from "../hooks/useLocationPhotos";
import { formatTakenAt } from "../lib/format";

const SWIPE_THRESHOLD_PX = 50;

interface PhotoViewerProps {
  photos: PhotoWithUrl[];
  initialIndex: number;
  onClose: () => void;
}

function clampIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(index, 0), total - 1);
}

export function PhotoViewer({ photos, initialIndex, onClose }: PhotoViewerProps) {
  const total = photos.length;

  const [index, setIndex] = useState(() => clampIndex(initialIndex, total));

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex = clampIndex(index, total);
  const current: PhotoWithUrl | null = total > 0 ? photos[safeIndex] : null;

  const goPrev = useCallback(() => {
    setIndex((i) => (total > 0 ? (clampIndex(i, total) - 1 + total) % total : 0));
  }, [total]);

  const goNext = useCallback(() => {
    setIndex((i) => (total > 0 ? (clampIndex(i, total) + 1) % total : 0));
  }, [total]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goPrev, goNext, onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    if (total < 2) return;

    const neighbors = [(safeIndex - 1 + total) % total, (safeIndex + 1) % total];

    for (const neighborIndex of neighbors) {
      const url = photos[neighborIndex]?.signedUrl;
      if (!url) continue;
      const image = new Image();
      image.src = url;
    }
  }, [safeIndex, total, photos]);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;

    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;

    if (delta < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const multiple = total > 1;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр фотографии"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/90 backdrop-blur-sm"
    >
      {current?.signedUrl ? (
        <img
          src={current.signedUrl}
          alt={formatTakenAt(current.taken_at, current.taken_precision)}
          draggable={false}
          className="max-h-[92vh] max-w-[92vw] cursor-default object-contain select-none"
        />
      ) : current ? (
        <div className="aspect-[4/3] w-[60vw] max-w-2xl animate-pulse rounded-xl bg-neutral-100/10" />
      ) : null}

      {multiple ? (
        <>
          <ViewerButton side="left" label="Предыдущее фото" onClick={goPrev} />
          <ViewerButton side="right" label="Следующее фото" onClick={goNext} />
        </>
      ) : null}

      <button
        ref={closeButtonRef}
        type="button"
        onClick={onClose}
        aria-label="Закрыть просмотр"
        className="group absolute top-edge right-edge z-10 grid size-11 cursor-pointer place-items-center before:absolute before:-inset-2.5 before:content-['']"
      >
        <span className="grid size-10 place-items-center rounded-full bg-neutral-950/45 text-white shadow-sm backdrop-blur-sm transition group-hover:bg-neutral-950/65 group-active:scale-95">
          <img src={crossIcon} alt="" className="size-5 brightness-0 invert" />
        </span>
      </button>

      {multiple ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-edge z-10 flex justify-center px-16 text-center text-white">
          <span className="rounded-full bg-neutral-950/50 px-3 py-0.5 text-sm font-semibold backdrop-blur-sm">
            {safeIndex + 1} / {total}
          </span>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

interface ViewerButtonProps {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}

function ViewerButton({ side, label, onClick }: ViewerButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`group absolute top-1/2 z-10 grid size-11 -translate-y-1/2 cursor-pointer place-items-center before:absolute before:-inset-3 before:content-[''] ${
        side === "left" ? "left-edge" : "right-edge"
      }`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-neutral-950/45 text-white shadow-sm backdrop-blur-sm transition group-hover:bg-neutral-950/65 group-active:scale-95">
        <img
          src={arrowIcon}
          alt=""
          className={`size-5 brightness-0 invert ${
            side === "left" ? "rotate-180" : ""
          }`}
        />
      </span>
    </button>
  );
}
