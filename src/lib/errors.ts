import { supabase } from "./supabase";

export class AppError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AppError";
  }
}

const AUTH_ERROR_CODES = new Set([
  "PGRST301", // JWT expired
  "PGRST302", // anonymous access disabled
]);

function readMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;

  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
    if (typeof record.error_description === "string") {
      return record.error_description;
    }
    if (typeof record.error === "string") return record.error;
  }

  return "";
}

function readStatus(error: unknown): number | null {
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (typeof record.status === "number") return record.status;
    if (typeof record.statusCode === "number") return record.statusCode;
  }
  return null;
}

function readCode(error: unknown): string | null {
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (typeof record.code === "string") return record.code;
  }
  return null;
}

export function isNetworkError(error: unknown): boolean {
  const message = readMessage(error).toLowerCase();
  return (
    message.includes("failed to fetch") ||
    message.includes("fetch failed") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("load failed")
  );
}

export function isAuthError(error: unknown): boolean {
  const status = readStatus(error);
  if (status === 401) return true;

  const code = readCode(error);
  if (code !== null && AUTH_ERROR_CODES.has(code)) return true;

  const message = readMessage(error).toLowerCase();
  return (
    message.includes("jwt") ||
    message.includes("invalid claim") ||
    message.includes("token is expired") ||
    message.includes("not authenticated")
  );
}

export function toUserMessage(
  error: unknown,
  fallback = "Что-то пошло не так. Попробуйте ещё раз.",
): string {
  if (isNetworkError(error)) {
    return "Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.";
  }
  if (isAuthError(error)) {
    return "Сессия истекла. Войдите заново.";
  }
  return fallback;
}

export function handleAuthError(error: unknown): void {
  if (isAuthError(error)) {
    void supabase.auth.signOut();
  }
}
