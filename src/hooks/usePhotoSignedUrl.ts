import { useCallback, useState } from "react";
import { getSignedUrls, invalidateSignedUrl } from "../lib/storage";

export interface UsePhotoSignedUrlResult {
  url: string | null;
  failed: boolean;
  handleError: () => void;
}

export function usePhotoSignedUrl(
  path: string,
  initialUrl: string | null,
): UsePhotoSignedUrlResult {
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [failed, setFailed] = useState(false);
  const [retried, setRetried] = useState(false);

  const handleError = useCallback(() => {
    if (retried) {
      setUrl(null);
      setFailed(true);
      return;
    }

    setRetried(true);
    invalidateSignedUrl(path);

    void getSignedUrls([path])
      .then((urls) => {
        const next = urls.get(path) ?? null;
        setUrl(next);
        setFailed(next === null);
      })
      .catch(() => {
        setUrl(null);
        setFailed(true);
      });
  }, [path, retried]);

  return { url, failed, handleError };
}
