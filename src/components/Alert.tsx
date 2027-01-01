import type { ReactNode } from "react";

const VARIANT_CLASS = {
  error: "border-danger/30 bg-danger-soft text-danger",
  success: "border-success/30 bg-success-soft text-success",
  warning: "border-warning/30 bg-warning-soft text-warning",
  info: "border-info/30 bg-info-soft text-info",
} as const;

export type AlertVariant = keyof typeof VARIANT_CLASS;

interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
  role?: "alert" | "status";
}

export function Alert({
  variant = "error",
  children,
  className = "",
  role,
}: AlertProps) {
  const roleAttr = role ?? (variant === "error" ? "alert" : "status");

  return (
    <div
      role={roleAttr}
      className={`rounded-lg border px-4 py-3 text-sm ${VARIANT_CLASS[variant]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
