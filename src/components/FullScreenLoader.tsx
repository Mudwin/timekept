/**
 * Нейтральный лоадер на весь экран — используется, пока идёт проверка сессии.
 */
export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg">
      <div
        role="status"
        aria-label="Загрузка"
        className="size-8 animate-spin rounded-full border-2 border-neutral-300 border-t-primary"
      />
    </div>
  );
}
