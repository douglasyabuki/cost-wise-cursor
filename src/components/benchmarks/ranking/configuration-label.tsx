import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Shows a reasoning-effort level as a compact monospace badge.
 * @param props - Effort label and optional layout classes.
 * @returns An outline badge with the uppercase effort level.
 */
export const EffortBadge = ({
  effort,
  className,
}: {
  effort: string;
  className?: string;
}) => (
  <Badge
    className={cn(
      "shrink-0 font-mono text-[10px] leading-none uppercase [text-box:trim-both_cap_alphabetic]",
      className,
    )}
    variant="outline"
  >
    {effort}
  </Badge>
);

/**
 * Shows a configuration's harness followed by its effort badge.
 * @param props - Optional harness name, effort level, and layout classes.
 * @returns The harness and badge, or muted "Unspecified" when neither is published.
 */
export const ConfigurationLabel = ({
  harness,
  effort,
  className,
}: {
  harness?: string | null;
  effort?: string | null;
  className?: string;
}) => {
  if (!harness && !effort) {
    return (
      <span className={cn("text-muted-foreground text-xs", className)}>
        Unspecified
      </span>
    );
  }
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5", className)}>
      {harness && <span className="truncate">{harness}</span>}
      {effort && <EffortBadge effort={effort} />}
    </span>
  );
};
