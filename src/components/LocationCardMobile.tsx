import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import calendarIcon from "../assets/icons/calendar.svg";
import crossIcon from "../assets/icons/cross.svg";
import {
  useLocationPhotos,
  type PhotoWithUrl,
} from "../hooks/useLocationPhotos";
import { usePhotoSignedUrl } from "../hooks/usePhotoSignedUrl";
import { useThumbnail } from "../hooks/useThumbnail";
import { formatTakenAt } from "../lib/format";

const SWIPE_THRESHOLD_PX = 50;
const ANIMATION_MS = 300;
const CLOSE_FALLBACK_MS = ANIMATION_MS + 100;

interface LocationCardMobileProps {
  locationId: string | null;
  onClose: () => void;
}

function LocationCardMobileComponent({
  locationId,
  onClose,
}: LocationCardMobileProps) {
  const { photos, loading, error } = useLocationPhotos(locationId);

  const hasPhotos = photos.length > 0;

  const [index, setIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);

  const closedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const finishClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => setClosing(true), []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [requestClose]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(finishClose, CLOSE_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [closing, finishClose]);

  const safeIndex = hasPhotos ? Math.min(index, photos.length - 1) : 0;
  const current: PhotoWithUrl | null = hasPhotos ? photos[safeIndex] : null;
  const multiple = photos.length > 1;

  const goPrev = useCallback(() => {
    setIndex((i) =>
      photos.length > 0 ? (i - 1 + photos.length) % photos.length : 0,
    );
  }, [photos.length]);

  const goNext = useCallback(() => {
    setIndex((i) => (photos.length > 0 ? (i + 1) % photos.length : 0));
  }, [photos.length]);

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

  const translateClass = closing
    ? "translate-y-full"
    : entered
      ? "translate-y-0"
      : "translate-y-full";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Фотографии локации"
      onTransitionEnd={(event) => {
        if (closing && event.propertyName === "transform") finishClose();
      }}
      className={`fixed inset-0 z-40 p-edge transition-transform duration-300 ease-out ${translateClass}`}
    >
      <div className="flex h-full w-full flex-col rounded-3xl border border-border-strong bg-accent-100 p-3 shadow-xl">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative min-h-0 w-full overflow-y-auto overscroll-contain rounded-xl bg-surface-sunken"
        >
          {loading ? (
            <div className="aspect-[4/3] w-full animate-pulse bg-surface-sunken" />
          ) : error ? (
            <CardMessage>Не удалось загрузить фотографии</CardMessage>
          ) : current ? (
            <MobilePhoto key={current.id} photo={current} />
          ) : (
            <CardMessage>Фотографий пока нет</CardMessage>
          )}

          {multiple && current && !loading ? (
            <div className="pointer-events-none absolute top-2 right-2 rounded-full bg-neutral-900/45 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
              {safeIndex + 1} / {photos.length}
            </div>
          ) : null}
        </div>

        <div className="mt-3 flex shrink-0 items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 items-center gap-2 text-lg text-text-muted">
            {current && !loading ? (
              <>
                <img src={calendarIcon} alt="" className="size-10 shrink-0" />
                <span>
                  {formatTakenAt(current.taken_at, current.taken_precision)}
                </span>
              </>
            ) : null}
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Закрыть карточку"
            className="group grid size-11 shrink-0 cursor-pointer place-items-center"
          >
            <span className="grid size-9 place-items-center rounded-full bg-neutral-500/55 text-white shadow-sm backdrop-blur-sm transition group-hover:bg-neutral-600/70 group-active:scale-95">
              <img
                src={crossIcon}
                alt=""
                className="size-4 brightness-0 invert"
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export const LocationCardMobile = memo(LocationCardMobileComponent);

function MobilePhoto({ photo }: { photo: PhotoWithUrl }) {
  const { url, failed, handleError } = usePhotoSignedUrl(
    photo.url,
    photo.signedUrl,
  );
  const thumbUrl = useThumbnail(url, undefined, handleError);

  if (failed) {
    return <CardMessage>Не удалось загрузить фото</CardMessage>;
  }

  return (
    <div className="w-full">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt=""
          draggable={false}
          onError={handleError}
          className="block h-auto w-full object-contain select-none"
        />
      ) : (
        <div className="aspect-[4/3] w-full animate-pulse bg-surface-sunken" />
      )}
    </div>
  );
}

function CardMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center px-4 text-center text-sm text-text-subtle">
      {children}
    </div>
  );
}
