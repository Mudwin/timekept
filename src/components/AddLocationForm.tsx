import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import crossIcon from "../assets/icons/cross.svg";
import { Alert } from "./Alert";
import { LocationPicker } from "../features/map/LocationPicker";
import {
  isImageFile,
  useCreateLocation,
  type CreateLocationProgress,
} from "../hooks/useCreateLocation";
import {
  useUpdateLocation,
  type UpdateLocationProgress,
} from "../hooks/useUpdateLocation";
import { usePhotoSignedUrl } from "../hooks/usePhotoSignedUrl";
import { useThumbnail } from "../hooks/useThumbnail";
import type { PhotoWithUrl } from "../hooks/useLocationPhotos";
import type { TakenPrecision } from "../lib/database.types";

const INPUT_CLASS =
  "w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-text placeholder:text-text-subtle disabled:opacity-60";

const FIELD_ERROR_CLASS = "mt-1 text-sm text-danger";

const PRECISION_OPTIONS: Array<{ value: TakenPrecision; label: string }> = [
  { value: "day", label: "День" },
  { value: "month", label: "Месяц" },
];

interface SelectedFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface FieldErrors {
  lat?: string;
  lng?: string;
  date?: string;
  files?: string;
}

function parseCoordinate(value: string): number {
  return Number(value.replace(",", ".").trim());
}

export interface EditLocationFormData {
  locationId: string;
  lat: number;
  lng: number;
  takenAt: string;
  takenPrecision: TakenPrecision;
  photos: PhotoWithUrl[];
}

interface AddLocationFormProps {
  edit?: EditLocationFormData;
  onSaved?: (locationId: string) => void;
  onCancel?: () => void;
}

export function AddLocationForm({
  edit,
  onSaved,
  onCancel,
}: AddLocationFormProps) {
  const isEdit = edit !== undefined;

  const create = useCreateLocation();
  const update = useUpdateLocation();

  const submitting = isEdit ? update.submitting : create.submitting;
  const progress = isEdit ? update.progress : create.progress;
  const error = isEdit ? update.error : create.error;

  const [lat, setLat] = useState(() => (edit ? String(edit.lat) : ""));
  const [lng, setLng] = useState(() => (edit ? String(edit.lng) : ""));
  const [precision, setPrecision] = useState<TakenPrecision>(
    () => edit?.takenPrecision ?? "day",
  );
  const [date, setDate] = useState(() => {
    if (!edit) return "";
    return edit.takenPrecision === "month"
      ? edit.takenAt.slice(0, 7)
      : edit.takenAt;
  });
  const [existingPhotos, setExistingPhotos] = useState<PhotoWithUrl[]>(
    () => edit?.photos ?? [],
  );
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [filesNotice, setFilesNotice] = useState<string | null>(null);
  const [createdLocationId, setCreatedLocationId] = useState<string | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const pickedCoordinates = useMemo(() => {
    if (lat.trim() === "" || lng.trim() === "") return null;

    const latValue = parseCoordinate(lat);
    const lngValue = parseCoordinate(lng);

    if (!Number.isFinite(latValue) || latValue < -90 || latValue > 90) {
      return null;
    }
    if (!Number.isFinite(lngValue) || lngValue < -180 || lngValue > 180) {
      return null;
    }

    return { lat: latValue, lng: lngValue };
  }, [lat, lng]);

  useEffect(
    () => () => {
      for (const item of filesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    },
    [],
  );

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      return { ...prev, [field]: undefined };
    });
  }

  function changePrecision(next: TakenPrecision) {
    if (next === precision) return;

    setPrecision(next);
    clearFieldError("date");
    setDate((current) => {
      if (!current) return current;
      if (next === "month") return current.slice(0, 7);
      return /^\d{4}-\d{2}$/.test(current) ? `${current}-01` : current;
    });
  }

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (picked.length === 0) return;

    const images: File[] = [];
    let skipped = 0;

    for (const file of picked) {
      if (isImageFile(file)) images.push(file);
      else skipped += 1;
    }

    if (images.length > 0) {
      setFiles((prev) => [
        ...prev,
        ...images.map((file) => ({
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
        })),
      ]);
      clearFieldError("files");
    }

    setFilesNotice(
      skipped > 0
        ? `Пропущено файлов, не являющихся изображениями: ${skipped}.`
        : null,
    );
  }

  function removeFile(id: string) {
    const target = files.find((item) => item.id === id);
    if (!target) return;

    URL.revokeObjectURL(target.previewUrl);
    setFiles((prev) => prev.filter((item) => item.id !== id));
  }

  function removeExistingPhoto(id: string) {
    setExistingPhotos((prev) => prev.filter((photo) => photo.id !== id));
    clearFieldError("files");
  }

  function resetForm() {
    for (const item of files) {
      URL.revokeObjectURL(item.previewUrl);
    }

    setFiles([]);
    setLat("");
    setLng("");
    setDate("");
    setPrecision("day");
    setFieldErrors({});
    setFilesNotice(null);

    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validate(): {
    latValue: number;
    lngValue: number;
    takenAt: string;
  } | null {
    const nextErrors: FieldErrors = {};
    const latValue = parseCoordinate(lat);
    const lngValue = parseCoordinate(lng);

    if (lat.trim() === "") {
      nextErrors.lat = "Укажите широту.";
    } else if (!Number.isFinite(latValue) || latValue < -90 || latValue > 90) {
      nextErrors.lat = "Широта должна быть числом от −90 до 90.";
    }

    if (lng.trim() === "") {
      nextErrors.lng = "Укажите долготу.";
    } else if (
      !Number.isFinite(lngValue) ||
      lngValue < -180 ||
      lngValue > 180
    ) {
      nextErrors.lng = "Долгота должна быть числом от −180 до 180.";
    }

    if (!date) {
      nextErrors.date =
        precision === "day" ? "Укажите дату съёмки." : "Укажите месяц съёмки.";
    } else if (precision === "day" && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = "Укажите дату в формате ГГГГ-ММ-ДД.";
    } else if (precision === "month" && !/^\d{4}-\d{2}$/.test(date)) {
      nextErrors.date = "Укажите месяц в формате ГГГГ-ММ.";
    }

    if (existingPhotos.length + files.length === 0) {
      nextErrors.files = "Добавьте хотя бы одну фотографию.";
    }

    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return null;

    return {
      latValue,
      lngValue,
      takenAt: precision === "month" ? `${date}-01` : date,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (!isEdit) setCreatedLocationId(null);

    const values = validate();
    if (!values) return;

    try {
      if (isEdit && edit) {
        const keptIds = new Set(existingPhotos.map((photo) => photo.id));

        await update.submit({
          locationId: edit.locationId,
          lat: values.latValue,
          lng: values.lngValue,
          takenAt: values.takenAt,
          takenPrecision: precision,
          keptPhotos: existingPhotos,
          removedPhotos: edit.photos.filter((photo) => !keptIds.has(photo.id)),
          newFiles: files.map((item) => item.file),
        });

        onSaved?.(edit.locationId);
      } else {
        const { locationId } = await create.submit({
          lat: values.latValue,
          lng: values.lngValue,
          takenAt: values.takenAt,
          takenPrecision: precision,
          files: files.map((item) => item.file),
        });

        setCreatedLocationId(locationId);
        resetForm();
      }
    } catch {
      // ...
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-sm"
    >
      {createdLocationId ? (
        <Alert variant="success" className="font-semibold">
          Локация добавлена на карту
        </Alert>
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}

      <fieldset
        disabled={submitting}
        className="m-0 min-w-0 space-y-5 border-0 p-0"
      >
        <div>
          <p className="text-sm font-semibold text-text">Координаты</p>
          <p className="mt-1 text-sm text-text-subtle">
            Введите широту и долготу вручную или выберите точку на карте ниже.
            Порядок: широта (lat), затем долгота (lng).
          </p>

          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lat"
                className="mb-1 block text-sm text-text-muted"
              >
                Широта
              </label>
              <input
                id="lat"
                name="lat"
                type="number"
                step="any"
                inputMode="decimal"
                min={-90}
                max={90}
                required
                placeholder="56.8389"
                value={lat}
                onChange={(event) => {
                  setLat(event.target.value);
                  clearFieldError("lat");
                }}
                aria-invalid={fieldErrors.lat ? true : undefined}
                aria-describedby={fieldErrors.lat ? "lat-error" : undefined}
                className={INPUT_CLASS}
              />
              {fieldErrors.lat ? (
                <p id="lat-error" className={FIELD_ERROR_CLASS}>
                  {fieldErrors.lat}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="lng"
                className="mb-1 block text-sm text-text-muted"
              >
                Долгота
              </label>
              <input
                id="lng"
                name="lng"
                type="number"
                step="any"
                inputMode="decimal"
                min={-180}
                max={180}
                required
                placeholder="60.6057"
                value={lng}
                onChange={(event) => {
                  setLng(event.target.value);
                  clearFieldError("lng");
                }}
                aria-invalid={fieldErrors.lng ? true : undefined}
                aria-describedby={fieldErrors.lng ? "lng-error" : undefined}
                className={INPUT_CLASS}
              />
              {fieldErrors.lng ? (
                <p id="lng-error" className={FIELD_ERROR_CLASS}>
                  {fieldErrors.lng}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-1 text-sm text-text-muted">Выбор места на карте</p>
          <LocationPicker
            coordinates={pickedCoordinates}
            disabled={submitting}
            onPick={(coords) => {
              setLat(coords.lat.toFixed(6));
              setLng(coords.lng.toFixed(6));
              clearFieldError("lat");
              clearFieldError("lng");
            }}
            onClear={() => {
              setLat("");
              setLng("");
            }}
          />
          <p className="mt-1 text-sm text-text-subtle">
            Кликните по карте, чтобы выбрать место. Клик по маркеру — убрать
            точку.
          </p>
        </div>

        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="taken-at" className="text-sm text-text-muted">
              Дата съёмки
            </label>

            <div
              role="group"
              aria-label="Точность даты"
              className="inline-flex rounded-lg border border-border-strong bg-surface-muted p-1"
            >
              {PRECISION_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => changePrecision(option.value)}
                  aria-pressed={precision === option.value}
                  className={`cursor-pointer rounded-md px-3 py-1 text-sm font-medium transition ${
                    precision === option.value
                      ? "bg-surface text-text shadow-sm"
                      : "text-text-muted hover:text-text"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <input
            id="taken-at"
            name="taken-at"
            type={precision === "day" ? "date" : "month"}
            required
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              clearFieldError("date");
            }}
            aria-invalid={fieldErrors.date ? true : undefined}
            aria-describedby={
              fieldErrors.date ? "taken-at-error" : "taken-at-hint"
            }
            className={INPUT_CLASS}
          />

          {fieldErrors.date ? (
            <p id="taken-at-error" className={FIELD_ERROR_CLASS}>
              {fieldErrors.date}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="photos"
            className="mb-1 block text-sm text-text-muted"
          >
            Фотографии
          </label>
          <input
            ref={fileInputRef}
            id="photos"
            name="photos"
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesChange}
            className="block w-full cursor-pointer rounded-lg border border-border-strong bg-surface text-sm text-text-muted file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:font-medium file:text-primary-contrast hover:file:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          />

          <p className="mt-1 text-sm text-text-subtle">
            {isEdit
              ? "Уберите ненужные фотографии и при необходимости добавьте новые."
              : "Можно выбрать несколько изображений."}
          </p>

          {existingPhotos.length > 0 ? (
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {existingPhotos.map((photo) => (
                <li
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-sunken"
                >
                  <ExistingPhotoPreview photo={photo} />
                  <button
                    type="button"
                    onClick={() => removeExistingPhoto(photo.id)}
                    aria-label="Убрать фотографию"
                    className="group absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-neutral-950/55 backdrop-blur-sm transition hover:bg-neutral-950/75 active:scale-95 disabled:cursor-not-allowed"
                  >
                    <img
                      src={crossIcon}
                      alt=""
                      className="size-3 brightness-0 invert"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {filesNotice ? (
            <Alert variant="warning" className="mt-1">
              {filesNotice}
            </Alert>
          ) : null}

          {fieldErrors.files ? (
            <p className={FIELD_ERROR_CLASS}>{fieldErrors.files}</p>
          ) : null}

          {files.length > 0 ? (
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {files.map((item) => (
                <li
                  key={item.id}
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-sunken"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(item.id)}
                    aria-label={`Убрать «${item.file.name}»`}
                    className="group absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-neutral-950/55 backdrop-blur-sm transition hover:bg-neutral-950/75 active:scale-95 disabled:cursor-not-allowed"
                  >
                    <img
                      src={crossIcon}
                      alt=""
                      className="size-3 brightness-0 invert"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {progress ? (
          <SubmitProgress progress={progress} isEdit={isEdit} />
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-primary px-4 py-2 font-medium text-primary-contrast transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Сохраняем…"
              : isEdit
                ? "Сохранить изменения"
                : "Сохранить точку"}
          </button>

          {isEdit && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2 font-medium text-text transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:shrink-0"
            >
              Отмена
            </button>
          ) : null}
        </div>
      </fieldset>
    </form>
  );
}

type FormProgress = CreateLocationProgress | UpdateLocationProgress;

function SubmitProgress({
  progress,
  isEdit,
}: {
  progress: FormProgress;
  isEdit: boolean;
}) {
  let label: string;

  if (progress.stage === "location") {
    label = isEdit ? "Сохраняем координаты…" : "Создаём локацию…";
  } else if (progress.stage === "cleanup") {
    label = "Удаляем фотографии…";
  } else if (progress.stage === "upload") {
    const current = Math.min(progress.uploaded + 1, progress.total);
    label = `Загружаем фотографии: ${current} из ${progress.total}`;
  } else if (progress.stage === "dates") {
    label = "Обновляем дату…";
  } else {
    label = "Сохраняем фотографии…";
  }

  let percent = 0;
  if (progress.stage === "photos" || progress.stage === "dates") {
    percent = 100;
  } else if (progress.total > 0) {
    percent = Math.round((progress.uploaded / progress.total) * 100);
  }

  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <p className="text-sm text-text-muted">{label}</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-sunken">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function ExistingPhotoPreview({ photo }: { photo: PhotoWithUrl }) {
  const { url, failed, handleError } = usePhotoSignedUrl(
    photo.url,
    photo.signedUrl,
  );
  const thumbUrl = useThumbnail(url, { maxWidthOrHeight: 320 }, handleError);

  if (failed) {
    return (
      <div className="grid h-full w-full place-items-center text-xs text-text-subtle">
        Ошибка
      </div>
    );
  }

  if (!thumbUrl) {
    return <div className="h-full w-full animate-pulse bg-surface-sunken" />;
  }

  return (
    <img
      src={thumbUrl}
      alt=""
      draggable={false}
      onError={handleError}
      className="h-full w-full object-cover"
    />
  );
}
