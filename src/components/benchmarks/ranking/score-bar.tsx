import { MeasurementValue } from "@/components/benchmarks/measurement-value";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getModelColor } from "@/utils/model-colors";

interface ScoreBarProps {
  model: string;
  score: number;
  value: string;
  label?: string;
  note?: string;
  confidence?: { lower: number; upper: number };
}

const clampPercentage = (fraction: number): number =>
  Math.min(100, Math.max(0, fraction * 100));

/**
 * Shows a benchmark score on a fixed 0–100 scale with the model's color.
 * @param props - Model, fractional score, formatted value, and optional label,
 * note, and fractional confidence bounds.
 * @returns A visible score and a decorative bar. When bounds are supplied, a
 * keyboard-focusable marker exposes the interval.
 */
export const ScoreBar = ({
  model,
  score,
  value,
  label,
  note,
  confidence,
}: ScoreBarProps) => {
  const color = getModelColor(model);
  const position = clampPercentage(score);
  const markerClassName =
    "border-card absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2";
  const markerStyle = { backgroundColor: color, left: `${position}%` };
  const intervalLabel = confidence
    ? `${(confidence.lower * 100).toFixed(1)}% – ${(confidence.upper * 100).toFixed(1)}%`
    : "";
  const start = confidence ? clampPercentage(confidence.lower) : 0;
  const end = confidence ? clampPercentage(confidence.upper) : 0;

  return (
    <div className="flex min-w-0 flex-col">
      {label && <span className="text-muted-foreground text-xs">{label}</span>}
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          aria-hidden={confidence ? undefined : true}
          className="relative h-5 min-w-0 flex-1"
          data-score-track=""
        >
          <div className="bg-muted absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-sm" />
          <div
            className="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-sm transition-[width] duration-200 motion-reduce:transition-none"
            style={{ backgroundColor: color, width: `${position}%` }}
          />
          {confidence ? (
            <>
              <div
                className="bg-foreground/80 absolute top-1/2 h-px -translate-y-1/2"
                style={{
                  left: `${start}%`,
                  width: `${Math.max(0, end - start)}%`,
                }}
              >
                <span className="bg-foreground/80 absolute top-1/2 left-0 h-2 w-px -translate-y-1/2" />
                <span className="bg-foreground/80 absolute top-1/2 right-0 h-2 w-px -translate-y-1/2" />
              </div>
              <Tooltip>
                <TooltipTrigger
                  aria-label={`Confidence interval ${intervalLabel}`}
                  className={cn(
                    markerClassName,
                    "focus-visible:outline-ring p-0 focus-visible:outline-2 focus-visible:outline-offset-2",
                  )}
                  style={markerStyle}
                  type="button"
                />
                <TooltipContent>{intervalLabel}</TooltipContent>
              </Tooltip>
            </>
          ) : (
            <span className={markerClassName} style={markerStyle} />
          )}
        </div>
        <div className="shrink-0 text-right">
          <MeasurementValue value={value} note={note} />
        </div>
      </div>
    </div>
  );
};
