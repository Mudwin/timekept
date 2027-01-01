import { useCallback, useState } from "react";
import { Link } from "react-router";
import {
  AddLocationForm,
  type EditLocationFormData,
} from "../components/AddLocationForm";
import { LocationsTable } from "../components/LocationsTable";
import { Alert } from "../components/Alert";
import { useDeleteLocation } from "../hooks/useDeleteLocation";
import {
  useEditLocations,
  type EditLocationItem,
} from "../hooks/useEditLocations";

export function EditPage() {
  const { items, loading, error, refetch } = useEditLocations();
  const { remove, deleting, error: deleteError } = useDeleteLocation();
  const [editing, setEditing] = useState<EditLocationFormData | null>(null);

  const startEdit = useCallback((item: EditLocationItem) => {
    const first = item.firstPhoto;
    setEditing({
      locationId: item.location.id,
      lat: item.location.lat,
      lng: item.location.lng,
      takenAt: first?.taken_at ?? "",
      takenPrecision: first?.taken_precision ?? "day",
      photos: item.photos,
    });
  }, []);

  const cancelEdit = useCallback(() => setEditing(null), []);

  const handleSaved = useCallback(() => {
    setEditing(null);
    void refetch();
  }, [refetch]);

  const handleDelete = useCallback(
    async (locationId: string, photoPaths: string[]) => {
      const confirmed = window.confirm(
        "Вы уверены, что хотите удалить локацию вместе со всеми фотографиями?",
      );
      if (!confirmed) return;

      try {
        await remove({ locationId, photoPaths });
        void refetch();
      } catch {
        // ...
      }
    },
    [remove, refetch],
  );

  return (
    <main className="min-h-dvh bg-bg px-4 py-8">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-text">
              {editing ? "Редактирование точки" : "Все точки"}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Маршрут доступен только по прямой ссылке /edit.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex shrink-0 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-contrast transition hover:bg-primary-hover active:bg-primary-active"
          >
            К карте
          </Link>
        </div>

        {deleteError ? (
          <Alert variant="error" className="mb-4">
            {deleteError}
          </Alert>
        ) : null}

        {editing ? (
          <div className="max-w-xl">
            <AddLocationForm
              key={editing.locationId}
              edit={editing}
              onSaved={handleSaved}
              onCancel={cancelEdit}
            />
          </div>
        ) : (
          <LocationsTable
            items={items}
            loading={loading}
            error={error}
            deleting={deleting}
            onEdit={startEdit}
            onDelete={handleDelete}
          />
        )}
      </div>
    </main>
  );
}
