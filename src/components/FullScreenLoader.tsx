import { Spinner } from "./Spinner";

export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg">
      <Spinner label="Загрузка" />
    </div>
  );
}
