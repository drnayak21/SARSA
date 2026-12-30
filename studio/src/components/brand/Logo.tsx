import { cn } from "../../lib/utils";

export function Logo({
  className,
  markOnly = false,
  inverted = false,
}: {
  className?: string;
  markOnly?: boolean;
  /** Draw the mark in the page colour, for use on a foreground-coloured cover. */
  inverted?: boolean;
}) {
  const ink = inverted ? "var(--background)" : "var(--foreground)";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 28 40" className="h-8 w-auto" aria-hidden="true">
        <path d="M26 2 2 14v9L26 11z" fill={ink} />
        <path d="M2 14l24 12v-8L10 10z" fill={ink} opacity="0.45" />
        <path d="M26 18 2 30v9l24-12z" fill={ink} />
      </svg>
      {!markOnly && (
        <span className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          SARSA
        </span>
      )}
    </span>
  );
}
