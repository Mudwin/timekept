import { Link } from "react-router";

export function AddLocationPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg text-text">
      <p className="text-sm text-text-muted">
        Форма добавления точки скоро появится
      </p>
      <Link
        to="/"
        className="text-sm font-medium text-primary hover:text-primary-hover"
      >
        Назад к карте
      </Link>
    </main>
  );
}
