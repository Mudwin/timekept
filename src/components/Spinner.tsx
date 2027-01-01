const SIZE_CLASS = {
  sm: "size-5 border-2",
  md: "size-8 border-2",
} as const;

interface SpinnerProps {
  size?: keyof typeof SIZE_CLASS;
  label?: string;
  className?: string;
}

export function Spinner({
  size = "md",
  label = "Загрузка",
  className = "",
}: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block animate-spin rounded-full border-neutral-300 border-t-primary ${SIZE_CLASS[size]} ${className}`.trim()}
    />
  );
}
