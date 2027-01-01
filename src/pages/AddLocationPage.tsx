import { Link } from "react-router";
import { AddLocationForm } from "../components/AddLocationForm";

export function AddLocationPage() {
  return (
    <main className="min-h-dvh bg-bg px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-text">Новая точка</h1>
            <p className="mt-1 text-sm text-text-muted">
              Маршрут доступен только по прямой ссылке /add.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex shrink-0 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-contrast transition hover:bg-primary-hover active:bg-primary-active"
          >
            К карте
          </Link>
        </div>

        <AddLocationForm />
      </div>
    </main>
  );
}
