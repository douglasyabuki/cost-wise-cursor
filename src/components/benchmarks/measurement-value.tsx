/**
 * Presents a benchmark measurement with a monospace value.
 * @param props - Formatted value, optional annotation.
 * @returns A readable numeric label with optional secondary text.
 */
export const MeasurementValue = ({
  value,
  note,
}: {
  value: string;
  note?: string;
}) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <span className="font-mono text-sm leading-tight font-medium tabular-nums">
      {value}
    </span>
    {note && (
      <span className="text-muted-foreground text-xs leading-tight">
        {note}
      </span>
    )}
  </div>
);
