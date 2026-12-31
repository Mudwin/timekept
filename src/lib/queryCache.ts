type CacheClearer = () => void;

const clearers = new Set<CacheClearer>();

export function registerCacheClearer(clearer: CacheClearer): () => void {
  clearers.add(clearer);
  return () => {
    clearers.delete(clearer);
  };
}

export function clearAllCaches(): void {
  for (const clearer of clearers) {
    try {
      clearer();
    } catch (error) {
      console.warn("Сброс кэша завершился ошибкой:", error);
    }
  }
}
