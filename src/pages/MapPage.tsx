import { useAuth } from "../features/auth/AuthContext";

export function MapPage() {
  const { signOut } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg text-text">
      <p className="text-sm text-text-muted">Карта скоро появится</p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="rounded-lg border border-border-strong px-4 py-2 text-sm font-medium text-text hover:bg-surface-muted"
      >
        Выйти
      </button>
    </main>
  );
}
