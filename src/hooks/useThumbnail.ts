import { useEffect, useState } from "react";
import { getThumbnailUrl, type ThumbnailOptions } from "../lib/image";

export function useThumbnail(
  sourceUrl: string | null,
  options?: ThumbnailOptions,
): string | null {
  const maxWidthOrHeight = options?.maxWidthOrHeight;
  const quality = options?.quality;
  const [ready, setReady] = useState<{ source: string; url: string } | null>(
    null,
  );

  useEffect(() => {
    if (!sourceUrl) return;

    let cancelled = false;

    getThumbnailUrl(sourceUrl, { maxWidthOrHeight, quality })
      .then((next) => {
        if (!cancelled) setReady({ source: sourceUrl, url: next });
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn(
          "Не удалось подготовить превью, показываю оригинал:",
          error,
        );
        setReady({ source: sourceUrl, url: sourceUrl });
      });

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, maxWidthOrHeight, quality]);

  return ready && ready.source === sourceUrl ? ready.url : null;
}
