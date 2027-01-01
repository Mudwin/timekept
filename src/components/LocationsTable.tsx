import editIcon from "../assets/icons/edit.svg";
import deleteIcon from "../assets/icons/delete.svg";
import type { PhotoWithUrl } from "../hooks/useLocationPhotos";
import type { EditLocationItem } from "../hooks/useEditLocations";
import { usePhotoSignedUrl } from "../hooks/usePhotoSignedUrl";
import { useThumbnail } from "../hooks/useThumbnail";
import { formatTakenAt } from "../lib/format";
import { Alert } from "./Alert";

interface LocationsTableProps {
  items: EditLocationItem[];
  loading: boolean;
  error: Error | null;
  deleting: boolean;
  onEdit: (item: EditLocationItem) => void;
  onDelete: (locationId: string, photoPaths: string[]) => void;
}

export function LocationsTable({
  items,
  loading,
  error,
  deleting,
  onEdit,
  onDelete,
}: LocationsTableProps) {
  if (loading) {
    return <Alert variant="info">Загружаем точки…</Alert>;
  }

  if (error) {
    return <Alert variant="error">Не удалось загрузить точки</Alert>;
  }

  if (items.length === 0) {
    return <Alert variant="info">Пока нет ни одной точки.</Alert>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-text-muted">
            <th className="px-4 py-3 font-medium">Фото</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">
              Координаты
            </th>
            <th className="px-4 py-3 font-medium">Дата</th>
            <th className="px-4 py-3 text-right font-medium">Действия</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.location.id}
              className="border-b border-border last:border-0"
            >
              <td className="px-4 py-3">
                <ThumbnailCell photo={item.firstPhoto} />
              </td>
              <td className="hidden px-4 py-3 font-mono text-text md:table-cell">
                {item.location.lat.toFixed(6)}, {item.location.lng.toFixed(6)}
              </td>
              <td className="px-4 py-3 text-text-muted">
                {item.firstPhoto
                  ? formatTakenAt(
                      item.firstPhoto.taken_at,
                      item.firstPhoto.taken_precision,
                    )
                  : "—"}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <ActionButton
                    label="Редактировать"
                    icon={editIcon}
                    tone="neutral"
                    onClick={() => onEdit(item)}
                  />
                  <ActionButton
                    label="Удалить"
                    icon={deleteIcon}
                    tone="danger"
                    disabled={deleting}
                    onClick={() =>
                      onDelete(
                        item.location.id,
                        item.photos.map((photo) => photo.url),
                      )
                    }
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ThumbnailCell({ photo }: { photo: PhotoWithUrl | null }) {
  const { url, failed, handleError } = usePhotoSignedUrl(
    photo?.url ?? "",
    photo?.signedUrl ?? null,
  );
  const thumbUrl = useThumbnail(
    photo ? url : null,
    { maxWidthOrHeight: 160, quality: 0.7 },
    handleError,
  );

  if (!photo || failed) {
    return (
      <div className="grid size-14 place-items-center rounded-lg border border-border bg-surface-sunken text-xs text-text-subtle">
        {failed ? "ошибка" : "нет"}
      </div>
    );
  }

  return (
    <div className="size-14 overflow-hidden rounded-lg border border-border bg-surface-sunken">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt=""
          draggable={false}
          onError={handleError}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-surface-sunken" />
      )}
    </div>
  );
}

interface ActionButtonProps {
  label: string;
  icon: string;
  tone: "neutral" | "danger";
  disabled?: boolean;
  onClick: () => void;
}

function ActionButton({
  label,
  icon,
  tone,
  disabled,
  onClick,
}: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid size-11 cursor-pointer place-items-center rounded-xl border border-border-strong bg-surface transition hover:bg-surface-muted active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 md:size-9 md:rounded-lg"
    >
      <span
        aria-hidden="true"
        className={`size-6 md:size-5 ${tone === "danger" ? "bg-danger" : "bg-text"}`}
        style={{
          maskImage: `url("${icon}")`,
          WebkitMaskImage: `url("${icon}")`,
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskSize: "contain",
          WebkitMaskSize: "contain",
        }}
      />
    </button>
  );
}
