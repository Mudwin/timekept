import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "./AuthContext";
import { FullScreenLoader } from "../../components/FullScreenLoader";
import { Alert } from "../../components/Alert";

export function LoginScreen() {
  const { status, signIn } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      navigate("/", { replace: true });
    }
  }, [status, navigate]);

  if (status !== "unauthenticated") {
    return <FullScreenLoader />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await signIn(password);
    } catch {
      setError("Неверный пароль");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-sm"
      >
        <label htmlFor="password" className="sr-only">
          Пароль
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={submitting}
          aria-invalid={error ? true : undefined}
          placeholder="Пароль"
          className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-text placeholder:text-text-subtle disabled:opacity-60"
        />

        {error && (
          <Alert variant="error" className="mt-3">
            {error}
          </Alert>
        )}

        <button
          type="submit"
          disabled={submitting || password.length === 0}
          className="mt-4 w-full rounded-lg bg-primary px-4 py-2 font-medium text-primary-contrast hover:bg-primary-hover disabled:opacity-60"
        >
          {submitting ? "Вход…" : "Войти"}
        </button>
      </form>
    </main>
  );
}
