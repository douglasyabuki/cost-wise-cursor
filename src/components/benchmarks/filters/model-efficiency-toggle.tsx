import { ChartColumn, ChartColumnIncreasing } from "lucide-react";

import { Toggle } from "@/components/ui/toggle";

/**
 * Public properties for the model-efficiency view toggle.
 *
 * @property hiddenConfigurationCount - Number of outperformed configurations hidden by the view.
 * @property showMoreEfficientOnly - Whether the reduced model set is active.
 * @property onShowMoreEfficientOnlyChange - Called when the toggle state changes.
 */
export interface ModelEfficiencyToggleProps {
  hiddenConfigurationCount: number;
  showMoreEfficientOnly: boolean;
  onShowMoreEfficientOnlyChange: (showMoreEfficientOnly: boolean) => void;
}

/**
 * Switches between showing all selected models and only more efficient models.
 *
 * The control leaves manual configuration selection unchanged. The More
 * efficient models view hides outperformed configurations from charts and
 * rankings.
 *
 * @param props - Toggle state, selected-model count, and change handler.
 * @returns A keyboard-accessible model-efficiency toggle and status.
 */
export const ModelEfficiencyToggle = ({
  hiddenConfigurationCount,
  onShowMoreEfficientOnlyChange,
  showMoreEfficientOnly,
}: ModelEfficiencyToggleProps) => {
  const status = showMoreEfficientOnly
    ? hiddenConfigurationCount === 0
      ? "No outperformed configurations found."
      : `${hiddenConfigurationCount} outperformed configuration${hiddenConfigurationCount === 1 ? " is" : "s are"} hidden from the chart and ranking.`
    : "";
  const viewLabel = "More efficient models";
  const viewDescription = showMoreEfficientOnly
    ? "Show all selected configurations"
    : "Show only more efficient models based on cost and score";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle
        aria-label={viewLabel}
        onPressedChange={onShowMoreEfficientOnlyChange}
        pressed={showMoreEfficientOnly}
        size="sm"
        title={viewDescription}
        variant="default"
      >
        {showMoreEfficientOnly ? (
          <ChartColumnIncreasing
            aria-hidden
            className="hidden min-[360px]:inline"
            data-icon="inline-start"
          />
        ) : (
          <ChartColumn
            aria-hidden
            className="hidden min-[360px]:inline"
            data-icon="inline-start"
          />
        )}
        <span className="min-[360px]:hidden">More efficient</span>
        <span className="hidden min-[360px]:inline">{viewLabel}</span>
      </Toggle>

      {showMoreEfficientOnly && (
        <span aria-live="polite" className="sr-only" role="status">
          {status}
        </span>
      )}
    </div>
  );
};
